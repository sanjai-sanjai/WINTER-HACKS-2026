"""'Does mine look right?' — compare the cook's pan with Nani's frame for the same step."""
import base64
import binascii
import os
import re

from common import deps
from common.http import body, error, path, respond
from common.llm import converse, image_block, parse_json_loose

MAX_BYTES = 1_500_000
VERDICTS = {"looks_right", "not_yet", "gone_too_far"}
FALLBACK = {"verdict": "not_yet", "advice": "I could not see clearly — hold the camera closer to the pan."}

SYSTEM = """You are Annapurna helping a beginner cook a family recipe. Image 1 is Nani's pan at the end of this step. Image 2 is the beginner's pan now.
Compare colour, texture, thickness and amount. Reply with ONLY JSON: {"verdict":"looks_right"|"not_yet"|"gone_too_far","advice":string}
advice: at most 2 short sentences, warm and specific, e.g. "Hers is darker brown. Cook 3–4 more minutes on low flame." Say what to do next."""


def _two_sentences(text):
    parts = re.findall(r"[^.!?।]+[.!?।]?", text.strip())
    return " ".join(p.strip() for p in parts[:2] if p.strip())


def handler(event, _ctx):
    rid, idx = path(event, "id"), path(event, "index")
    try:
        photo = base64.b64decode(body(event).get("photoJpegBase64") or "", validate=True)
    except (binascii.Error, ValueError):
        return error(400, "photoJpegBase64 must be base64")
    if not photo:
        return error(400, "photoJpegBase64 is required")
    if len(photo) > MAX_BYTES:
        return error(413, "Photo is too large")
    item = deps.store().get(rid)
    step = next((s for s in (item or {}).get("steps", []) if str(s["index"]) == str(idx)), None)
    if not step:
        return error(404, "Step not found")
    content = []
    if step.get("frameKey"):
        content.append(image_block(deps.media().get_bytes(step["frameKey"])))
    content.append(image_block(photo))
    content.append({"text": f"Step {step['index']}: {step['instruction']}\nWhen done it should look: {step.get('visualCue') or 'like image 1'}"})
    try:
        raw = parse_json_loose(converse(os.environ["LIVE_MODEL_ID"], SYSTEM, content, max_tokens=200))
    except Exception:
        return respond(200, dict(FALLBACK))
    if not raw or raw.get("verdict") not in VERDICTS or not str(raw.get("advice") or "").strip():
        return respond(200, dict(FALLBACK))
    return respond(200, {"verdict": raw["verdict"], "advice": _two_sentences(str(raw["advice"]))})
