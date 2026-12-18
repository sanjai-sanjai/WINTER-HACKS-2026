"""Bedrock Nova watches the whole recording and splits it into timed actions."""
import os

from common import deps
from common.llm import converse, parse_json_loose

MAX_SEC = 12 * 60
FORMATS = {"video/webm": "webm", "video/mp4": "mp4", "video/quicktime": "mov"}

SYSTEM = """You watch a home cooking video of an Indian grandmother making a family recipe.
Split it into the cooking steps a beginner must follow, in order.
Reply with ONLY JSON: {"steps":[{"startSec":number,"endSec":number,"action":string,"visualCue":string,"ingredientsSeen":[string]}]}
- action: what her hands do, in plain English (e.g. "adds a ladle of ghee to the kadhai").
- visualCue: how the food LOOKS at the end of the step, so a beginner can match it (e.g. "carrots turn soft and darker orange"). Use "until ..." when she cooks until a look.
- Between 4 and 12 steps. Times in seconds from the start of the video."""


class VideoTooLong(Exception):
    pass


class NoCookingSeen(ValueError):
    """Nova found no cooking steps: the camera wasn't on the pan, or the clip is too short."""


def handler(event, _ctx):
    rid = event["recipeId"]
    store = deps.store()
    item = store.get(rid) or {}
    if float(item.get("durationSec") or 0) > MAX_SEC:
        raise VideoTooLong("Video is longer than 12 minutes — please trim and try again")
    store.update(rid, stage="WATCHING")
    fmt = FORMATS.get(str(event.get("videoMime", "")).split(";")[0], "mp4")
    video = {"format": fmt, "source": {"s3Location": {"uri": f"s3://{os.environ['BUCKET_NAME']}/{event['videoKey']}"}}}
    steps = []
    for temperature in (0.2, 0.6):  # one retry: Nova sometimes answers in prose instead of JSON
        text = converse(os.environ["VIDEO_MODEL_ID"], SYSTEM, [{"video": video}, {"text": f"Dish: {item.get('dishName', '')}"}], max_tokens=3000, temperature=temperature)
        data = parse_json_loose(text)
        steps = data.get("steps") if data else None
        if isinstance(steps, list) and steps:
            break
        steps = []
    # No steps seen: the recipe writer still builds the recipe from what she said (build_recipe fails only if both are empty).
    clean = [
        {
            "startSec": float(s.get("startSec") or 0),
            "endSec": float(s.get("endSec") or 0),
            "action": str(s.get("action") or ""),
            "visualCue": str(s.get("visualCue") or ""),
            "ingredientsSeen": [str(i) for i in s.get("ingredientsSeen") or []],
        }
        for s in steps
        if isinstance(s, dict)
    ]
    return {"durationSec": item.get("durationSec") or 0, "videoSteps": clean}
