"""A Strands agent turns what Nani said + what she did + Annapurna's live notes into a recipe a beginner can follow."""
import json
import os
import re
from typing import Optional

from pydantic import BaseModel, Field

from common import deps

VAGUE = re.compile(r"≈|\babout\b|\bthoda\b|\bandaaz\b|\bapprox|\bjitna\b", re.I)


class DraftIngredient(BaseModel):
    name: str
    quantity: str = Field(description="A beginner-friendly amount, e.g. 'about 2 tbsp'. Never leave it empty.")
    isEstimate: bool = Field(description="true if she did not measure it and this amount is your estimate")
    originalWords: str = Field(default="", description="Her exact words about the amount, e.g. 'thoda sa ghee'")


class DraftStep(BaseModel):
    index: int
    instruction: str = Field(description="One clear English instruction for a first-time cook")
    startSec: float
    endSec: float
    originalWords: str = Field(default="", description="Her own words for this step, Hinglish as spoken")
    visualCue: str = Field(default="", description="How it should LOOK when the step is done")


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


SYSTEM = """You are Annapurna, writing a family recipe so a grandchild who has never cooked can make it exactly like Nani.
You have tools for: her transcript (Hindi + English, with timestamps), the steps seen in the video, and the notes and answers captured live while she cooked.
Rules:
1. Match what she SAYS with what she DOES using the timestamps. Use get_transcript_window to read what she said during each video step.
2. Keep her own phrases (in quotes, as spoken) in originalWords.
3. Every unmeasured amount ("thoda sa", "andaaz se", a handful) gets a concrete beginner estimate like "about 2 tbsp" with isEstimate=true.
4. Prefer answers she gave live over your own estimates.
5. If something important is still unclear (time, flame, amount, how to tell it is done), add an openQuestion instead of guessing.
6. Steps in cooking order, covering the whole video, between 4 and 12 steps. Each step has startSec/endSec from the video and a visualCue."""


def validate_draft(draft: RecipeDraft, duration_sec: float) -> RecipeDraft:
    d = draft.model_copy(deep=True)
    dur = float(duration_sec or 0) or max((s.endSec for s in d.steps), default=0)
    steps = []
    for s in d.steps:
        s.startSec = max(0.0, min(float(s.startSec), dur))
        s.endSec = max(0.0, min(float(s.endSec), dur))
        if s.endSec > s.startSec:
            steps.append(s)
    steps.sort(key=lambda s: s.startSec)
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


def run_agent(ctx: dict) -> RecipeDraft:
    from strands import Agent, tool
    from strands.models import BedrockModel

    @tool
    def get_transcript_window(start_sec: float, end_sec: float) -> str:
        """What Nani said between start_sec and end_sec of the video, with timestamps."""
        lines = [f"[{s['startSec']:.0f}s] {s['text']}" for s in ctx["segments"] if s["endSec"] >= start_sec and s["startSec"] <= end_sec]
        return "\n".join(lines) or "(she was quiet)"

    @tool
    def get_video_steps() -> list:
        """The cooking actions seen in the video, with start/end seconds and how the food looked."""
        return ctx["videoSteps"]

    @tool
    def get_live_notes_and_answers() -> dict:
        """Notes Annapurna took live while Nani cooked, and the questions Nani answered then."""
        return {"notes": ctx["liveNotes"], "answers": ctx["liveQA"]}

    agent = Agent(
        model=BedrockModel(model_id=os.environ["AGENT_MODEL_ID"], region_name=os.environ.get("BEDROCK_REGION") or os.environ.get("AWS_REGION")),
        system_prompt=SYSTEM,
        tools=[get_transcript_window, get_video_steps, get_live_notes_and_answers],
        callback_handler=None,
    )
    prompt = (
        f"Write the recipe for {ctx['dishName']}, taught by {ctx['teacher']['relation']} ({ctx['teacher']['name']}). "
        f"The video is {ctx['durationSec']:.0f} seconds long. Read the video steps and live notes first, then the transcript around each step."
    )
    return agent.structured_output(RecipeDraft, prompt)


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
    draft = validate_draft(run_agent(ctx), ctx["durationSec"])
    if not draft.steps:
        raise ValueError("The recipe writer returned no usable steps")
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
