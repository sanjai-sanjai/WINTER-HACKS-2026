import base64
import os
import re

from common import deps
from common.http import body, error, respond
from common.llm import converse, image_block, parse_json_loose

NOTE_KINDS = {"ingredient", "technique", "answer", "tip"}
MIN_QUESTION_GAP = 30
EMPTY = {"notes": [], "ingredients": [], "question": None}

SYSTEM = """You are Annapurna, a warm Indian kitchen companion quietly watching a grandmother (Nani) cook and explain a family recipe in Hindi mixed with English.
You see one camera frame and hear what she said in the last few seconds.
Reply with ONLY a JSON object: {"notes":[{"text":string,"kind":"ingredient"|"technique"|"tip"}],"ingredients":[string],"question":string|null}
Rules:
- notes: at most 3, short English (under 12 words), keep Hindi cooking words as she says them (e.g. "thoda sa ghee — about 2 tbsp"). Only NEW facts not already in the notes list. Empty list if nothing new.
- ingredients: food only, never vessels, utensils or appliances (no pot, kadhai, tawa, cooker, plate, spoon, basket). Every ingredient she NAMES in what she just said (Hindi or English, e.g. "doodh" -> "milk (doodh)", "jeera" -> "cumin (jeera)") plus food you can SEE right now (e.g. "grated carrot", "ghee").
- When she names an ingredient with an amount, also add a note of kind "ingredient" with her words, e.g. "Cheeni — 'ek katori' (about 1 cup)".
- question: only when a real gap matters for a beginner — an unmeasured amount, a time, a flame level, or how to tell when it is done — and she is not already explaining it. One short, respectful Hinglish question addressed to Nani, written in Roman letters (never Devanagari), e.g. "Nani, doodh kitni der tak pakana hai?". Otherwise null.
- Never invent quantities as facts; say "about" for estimates."""


# Safety net for the rule above: the camera labels vessels already, the list is for food.
UTENSILS = {
    "pot", "pan", "kadhai", "kadai", "karahi", "tawa", "cooker", "kooker", "strainer", "sieve", "plate", "thali",
    "basket", "bowl", "katori", "spoon", "ladle", "spatula", "knife", "tandoor", "stove", "burner", "bucket", "cup",
    "glass", "jar", "vessel", "utensil", "whisk", "board", "oven", "belan", "chakla", "grater", "mortar", "pestle",
}


DESCRIBERS = {"metal", "steel", "iron", "pressure", "clay", "wooden", "small", "big", "large", "non", "stick", "frying", "cooking", "hot", "empty", "a", "the"}


def _is_food(item):
    """A vessel is a name made only of vessel words ("Metal Plate", "Pressure Cooker (Kooker)"); "1 katori cheeni" is food."""
    name = item.split("(")[0].lower()
    words = [w for w in re.findall(r"[a-z]+", name) if w not in DESCRIBERS]
    return not words or not all(w in UTENSILS or w.rstrip("s") in UTENSILS for w in words)


def _clean(raw, allow_question):
    if not isinstance(raw, dict):
        return dict(EMPTY)
    notes = [
        {"text": str(n.get("text", "")).strip()[:140], "kind": n.get("kind")}
        for n in raw.get("notes") or []
        if isinstance(n, dict) and n.get("kind") in NOTE_KINDS and str(n.get("text", "")).strip()
    ][:3]
    ingredients = [str(i).strip()[:40] for i in raw.get("ingredients") or [] if str(i).strip() and _is_food(str(i))][:5]
    q = raw.get("question")
    question = str(q).strip()[:200] if allow_question and isinstance(q, str) and q.strip() else None
    return {"notes": notes, "ingredients": ingredients, "question": question}


def observe(event, _ctx):
    b = body(event)
    allow_q = float(b.get("secondsSinceLastQuestion") or 0) >= MIN_QUESTION_GAP
    content = []
    frame = b.get("frameJpegBase64") or ""
    if frame:
        try:
            content.append(image_block(base64.b64decode(frame)))
        except (ValueError, TypeError):
            pass
    known = "; ".join(map(str, (b.get("notes") or [])[-15:])) or "none yet"
    asked = "; ".join(map(str, (b.get("recentQuestions") or [])[-5:])) or "none"
    content.append(
        {
            "text": f"She just said: \"{str(b.get('transcriptDelta') or '').strip() or '(silence)'}\"\n"
            f"Notes so far: {known}\nQuestions already asked: {asked}\n"
            f"Minutes into cooking: {round(float(b.get('elapsedSec') or 0) / 60, 1)}\n"
            + ("You may ask a question if needed." if allow_q else "Do NOT ask a question now (question must be null).")
        }
    )
    try:
        text = converse(os.environ["LIVE_MODEL_ID"], SYSTEM, content, max_tokens=400)
    except Exception:  # throttling / network: a missed observation is fine
        return respond(200, dict(EMPTY))
    return respond(200, _clean(parse_json_loose(text), allow_q))


def speak(event, _ctx):
    text = str(body(event).get("text") or "").strip()
    if not text or len(text) > 300:
        return error(400, "text must be 1-300 characters")
    audio = deps.polly().synthesize_speech(
        Text=text, VoiceId="Kajal", Engine="neural", LanguageCode="hi-IN", OutputFormat="mp3"
    )["AudioStream"].read()
    return {
        "statusCode": 200,
        "headers": {"Content-Type": "audio/mpeg"},
        "isBase64Encoded": True,
        "body": base64.b64encode(audio).decode(),
    }
