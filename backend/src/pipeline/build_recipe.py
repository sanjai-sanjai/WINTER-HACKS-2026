"""A Strands agent turns what Nani said + what she did + Annapurna's live notes into a recipe a beginner can follow."""
import json
import os
import re
from typing import Optional

from pydantic import BaseModel, Field, field_validator, model_validator

from common import deps
from common.llm import converse, parse_json_loose

VAGUE = re.compile(r"≈|\babout\b|\bthoda\b|\bandaaz\b|\bapprox|\bjitna\b", re.I)


def _blank_to_empty(v):
    return "" if v is None else v


class DraftIngredient(BaseModel):
    name: str
    quantity: str = Field(description="A beginner-friendly amount, e.g. 'about 2 tbsp'. Never leave it empty.")
    isEstimate: bool = Field(description="true if she did not measure it and this amount is your estimate")
    originalWords: str = Field(default="", description="Her exact words about the amount, e.g. 'thoda sa ghee'")

    @model_validator(mode="before")
    @classmethod
    def _fill_blanks(cls, v):
        # Models leave amounts null when she didn't say one: keep the ingredient, mark the amount as an estimate.
        if isinstance(v, dict):
            v = dict(v)
            if not str(v.get("quantity") or "").strip():
                v["quantity"], v["isEstimate"] = "as needed", True
            if v.get("isEstimate") is None:
                v["isEstimate"] = True
            v["originalWords"] = _blank_to_empty(v.get("originalWords"))
        return v


class DraftStep(BaseModel):
    index: int
    instruction: str = Field(description="One clear English instruction for a first-time cook")
    startSec: float
    endSec: float
    originalWords: str = Field(default="", description="Her own words for this step, Hinglish as spoken")
    visualCue: str = Field(default="", description="How it should LOOK when the step is done")

    _blanks = field_validator("originalWords", "visualCue", mode="before")(classmethod(lambda cls, v: _blank_to_empty(v)))


class DraftQuestion(BaseModel):
    id: str = ""
    stepIndex: Optional[int] = None
    questionHi: str = Field(description="Short respectful Hinglish question to Nani")
    questionEn: str


class RecipeDraft(BaseModel):
    description: str = Field(description="2-3 warm sentences about the dish and who taught it")
    ingredients: list[DraftIngredient]
    steps: list[DraftStep]
    openQuestions: list[DraftQuestion] = []

    @model_validator(mode="before")
    @classmethod
    def _fill_blanks(cls, v):
        if isinstance(v, dict):
            v = dict(v)
            v["description"] = _blank_to_empty(v.get("description"))
            for k in ("ingredients", "steps", "openQuestions"):
                if v.get(k) is None:
                    v[k] = []
        return v


SYSTEM = """You are Annapurna, writing a family recipe so a grandchild who has never cooked can make it exactly like Nani.
You are given her transcript (Hindi + English, with timestamps), the steps seen in the video, and the notes and answers captured live while she cooked.
Rules:
1. Match what she SAYS with what she DOES using the timestamps. Read what she said during each video step.
2. Keep her own phrases (in quotes, as spoken) in originalWords.
3. Every unmeasured amount ("thoda sa", "andaaz se", a handful) gets a concrete beginner estimate like "about 2 tbsp" with isEstimate=true.
4. Prefer answers she gave live over your own estimates.
5. If something important is still unclear (time, flame, amount, how to tell it is done), add an openQuestion instead of guessing.
6. Steps in cooking order, covering the whole video, between 4 and 12 steps. Each step has startSec/endSec from the video and a visualCue.
7. If the video steps list is empty, build the steps from her transcript timestamps instead.
8. Ingredients: list EVERY ingredient she names in the transcript or that appears in the video steps or live notes, with her words."""


def validate_draft(draft: RecipeDraft, duration_sec: float) -> RecipeDraft:
    """Repair step timings rather than drop steps: a short clip with sloppy timestamps must still give a recipe."""
    d = draft.model_copy(deep=True)
    steps = [s for s in d.steps if s.instruction.strip()]
    dur = float(duration_sec or 0) or max((max(s.endSec, s.startSec) for s in steps), default=0) or float(len(steps))
    for s in steps:
        s.startSec = max(0.0, min(float(s.startSec), max(dur - 1, 0.0)))
        s.endSec = max(0.0, min(float(s.endSec), dur))
    steps.sort(key=lambda s: s.startSec)
    n = len(steps)
    for i, s in enumerate(steps):
        if i and s.startSec <= steps[i - 1].startSec:  # several steps stamped at one moment: spread them out
            s.startSec = min(steps[i - 1].startSec + 1, dur - 0.1 * (n - i))
    for i, s in enumerate(steps):
        if s.endSec <= s.startSec:  # run until the next step starts
            nxt = steps[i + 1].startSec if i + 1 < n else dur
            s.endSec = nxt if nxt > s.startSec else min(s.startSec + 1, dur)
    for i, s in enumerate(steps, 1):
        s.index = i
    d.steps = steps
    for ing in d.ingredients:
        if VAGUE.search(ing.quantity or ""):
            ing.isEstimate = True
    for i, q in enumerate(d.openQuestions, 1):
        q.id = f"q{i}"
        if q.stepIndex is not None and not 1 <= q.stepIndex <= len(steps):
            q.stepIndex = None
    return d


def build_prompt(ctx: dict) -> str:
    """Everything she said and did goes straight into the prompt, so the writer works from her recipe, not a guess."""
    said = "\n".join(f"[{float(x['startSec']):.0f}s] {x['text']}" for x in ctx["segments"]) or "(no speech was captured)"
    seen = "\n".join(
        f"[{float(v['startSec']):.0f}-{float(v['endSec']):.0f}s] {v.get('action', '')} | looks: {v.get('visualCue', '')} | seen: {', '.join(v.get('ingredientsSeen') or [])}"
        for v in ctx["videoSteps"]
    ) or "(no steps were recognised in the video: build the steps from her words and their timestamps)"
    notes = "\n".join(f"[{n.get('atSec', '')}s] {n.get('kind', '')}: {n.get('text', '')}" for n in ctx["liveNotes"]) or "(none)"
    answers = "\n".join(f"Q: {q.get('question', '')} A: {q.get('answer', '')}" for q in ctx["liveQA"]) or "(none)"
    return (
        f"Write the recipe for {ctx['dishName']}, taught by {ctx['teacher']['relation']} ({ctx['teacher']['name']}). "
        f"The video is {ctx['durationSec']:.0f} seconds long.\n\n"
        "WHAT SHE SAID (speech-to-text in Devanagari; she mixes English and Hindi, so English words appear in Hindi letters, "
        "e.g. कैरेट्स = carrots, मिल्क = milk, कैशट/कैश्यू/काजू = cashews, राइजिन्स/किशमिश = raisins, ड्राई फ्रूट्स = dry fruits; read them phonetically):\n"
        f"{said}\n\nWHAT THE CAMERA SAW:\n{seen}\n\nNOTES ANNAPURNA TOOK LIVE:\n{notes}\n\nANSWERS SHE GAVE LIVE:\n{answers}\n\n"
        "Use ONLY ingredients and steps that appear above. Never invent an ingredient, amount or step she did not say or show; "
        "Every ingredient needs a quantity: if she did not say one, give a typical home amount for this dish, e.g. 'about 1/2 litre', "
        "with isEstimate=true, and add an openQuestion to confirm it with her. Write instructions in plain English. "
        "Write every originalWords in Roman letters as she said it (Hinglish, e.g. 'thoda sa ghee', 'six to seven carrots'), never in Devanagari."
    )


JSON_SHAPE = (
    'Reply with ONLY a JSON object: {"description":string,"ingredients":[{"name":string,"quantity":string,"isEstimate":boolean,'
    '"originalWords":string}],"steps":[{"index":number,"instruction":string,"startSec":number,"endSec":number,"originalWords":string,'
    '"visualCue":string}],"openQuestions":[{"stepIndex":number|null,"questionHi":string,"questionEn":string}]}'
)


def _agent_draft(ctx: dict, prompt: str) -> RecipeDraft:
    from strands import Agent
    from strands.models import BedrockModel

    agent = Agent(
        model=BedrockModel(model_id=os.environ["AGENT_MODEL_ID"], region_name=os.environ.get("BEDROCK_REGION") or os.environ.get("AWS_REGION")),
        system_prompt=SYSTEM,
        callback_handler=None,
    )
    return agent.structured_output(RecipeDraft, prompt)


def run_agent(ctx: dict) -> RecipeDraft:
    prompt = build_prompt(ctx)
    try:
        return _agent_draft(ctx, prompt)
    except Exception:  # Nova sometimes skips the structured-output tool: ask for plain JSON instead
        text = converse(os.environ["AGENT_MODEL_ID"], SYSTEM + "\n" + JSON_SHAPE, [{"text": prompt}], max_tokens=4000, temperature=0.2)
        data = parse_json_loose(text)
        if not data:
            raise
        return RecipeDraft.model_validate(data)


# An amount is "said" only if it has a number or a kitchen measure; anything else ("unknown", "as desired", "roasted") is missing.
MEASURED = re.compile(
    r"\d|½|¼|¾|\b(cups?|katori|chamm?ach|spoons?|tbsp|tsp|pinch|chutki|handfuls?|mutthi|litres?|liters?|ml|grams?|g|kg|pieces?|glass(es)?|pods?|half|quarter|one|two|three|four|five|six|seven|eight|nine|ten|ek|do|teen|chaar|aadha|paav)\b",
    re.I,
)


def _unsaid(quantity: str) -> bool:
    return not MEASURED.search(quantity or "")


def fill_estimates(draft: RecipeDraft, dish: str) -> RecipeDraft:
    """She rarely measures: give every unmeasured ingredient a typical home amount, clearly marked as an estimate."""
    missing = [i for i in draft.ingredients if _unsaid(i.quantity)]
    if not missing:
        return draft
    try:
        text = converse(
            os.environ["AGENT_MODEL_ID"],
            "You are an experienced Indian home cook. Give typical amounts for a family-size batch (serves 4). "
            'Reply with ONLY a JSON object mapping each ingredient name exactly as given to an amount like "about 1/2 litre".',
            [{"text": f"Dish: {dish}\nIngredients: " + ", ".join(i.name for i in missing)}],
            max_tokens=400,
            temperature=0.2,
        )
        amounts = {str(k).strip().lower(): str(v).strip() for k, v in (parse_json_loose(text) or {}).items() if str(v).strip()}
    except Exception:  # estimates are a nicety: keep the recipe without them
        return draft
    d = draft.model_copy(deep=True)
    for ing in d.ingredients:
        guess = amounts.get(ing.name.strip().lower())
        if guess and _unsaid(ing.quantity):
            ing.quantity, ing.isEstimate = guess, True
    return d


def handler(event, _ctx):
    rid = event["recipeId"]
    store = deps.store()
    store.update(rid, stage="WRITING")
    item = store.get(rid)
    ctx = {
        "dishName": item["dishName"],
        "teacher": item["teacher"],
        "durationSec": float(item.get("durationSec") or 0),
        "segments": event.get("segments") or [],
        "videoSteps": event.get("videoSteps") or [],
        "liveNotes": item.get("liveNotes", []),
        "liveQA": item.get("liveQA", []),
    }
    draft = fill_estimates(validate_draft(run_agent(ctx), ctx["durationSec"]), ctx["dishName"])
    if not draft.steps:
        from pipeline.analyze_video import NoCookingSeen

        raise NoCookingSeen("Neither the video nor her words gave usable steps")
    data = json.loads(draft.model_dump_json())
    store.update(
        rid,
        description=data["description"],
        ingredients=data["ingredients"],
        steps=[{**s, "frameKey": ""} for s in data["steps"]],
        openQuestions=data["openQuestions"],
    )
    return {"recipeId": rid, "stepCount": len(data["steps"])}


REVISE_SYSTEM = """You are Annapurna updating a family recipe after Nani answered some questions.
Use her answers to replace estimates and vague steps. When an answer gives an exact amount, set isEstimate=false and put her words in originalWords.
Keep everything else (step order, times, her quotes, visual cues) unless an answer changes it. Return the full recipe. openQuestions: return an empty list."""


def revise_recipe(item: dict, qa: list) -> RecipeDraft:
    from strands import Agent
    from strands.models import BedrockModel

    current = {k: item.get(k) for k in ("dishName", "description", "ingredients")}
    current["steps"] = [{k: v for k, v in s.items() if k != "frameKey"} for s in item.get("steps", [])]
    agent = Agent(
        model=BedrockModel(model_id=os.environ["AGENT_MODEL_ID"], region_name=os.environ.get("BEDROCK_REGION") or os.environ.get("AWS_REGION")),
        system_prompt=REVISE_SYSTEM,
        callback_handler=None,
    )
    prompt = f"Current recipe:\n{json.dumps(current, ensure_ascii=False)}\n\nNani's answers:\n{json.dumps(qa, ensure_ascii=False)}"
    return agent.structured_output(RecipeDraft, prompt)
