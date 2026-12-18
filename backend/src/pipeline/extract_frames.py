"""Grab one photo per step from the recording with ffmpeg (Lambda layer at /opt/bin/ffmpeg)."""
import os
import re
import subprocess
import tempfile

from common import deps

FFMPEG = os.environ.get("FFMPEG_PATH", "/opt/bin/ffmpeg")
_UNTIL = re.compile(r"\b(until|till|jab tak)\b", re.I)


def pick_frame_sec(step):
    """Midpoint of the step; for "cook until it looks like X" steps, the end — that's the look to match."""
    start, end = float(step["startSec"]), float(step["endSec"])
    sec = end - 1 if _UNTIL.search(step.get("visualCue") or "") else (start + end) / 2
    return max(0, sec)


def _grab(video_path, sec, out_path):
    subprocess.run(
        [FFMPEG, "-y", "-loglevel", "error", "-ss", f"{sec:.2f}", "-i", video_path, "-frames:v", "1", "-vf", "scale=960:-2", "-q:v", "3", out_path],
        check=True,
        timeout=60,
    )


def handler(event, _ctx):
    rid = event["recipeId"]
    store, media = deps.store(), deps.media()
    store.update(rid, stage="PICTURING")
    item = store.get(rid)
    frame_keys = {}
    with tempfile.TemporaryDirectory() as tmp:
        video = os.path.join(tmp, "video")
        with open(video, "wb") as f:
            f.write(media.get_bytes(item["videoKey"]))
        for step in item["steps"]:
            out = os.path.join(tmp, f"{step['index']}.jpg")
            try:
                _grab(video, pick_frame_sec(step), out)
            except (subprocess.SubprocessError, OSError):
                continue  # a missing photo is better than a failed recipe
            key = f"frames/{rid}/{step['index']}.jpg"
            with open(out, "rb") as f:
                media.put_bytes(key, f.read(), "image/jpeg")
            frame_keys[str(step["index"])] = key
    hero = frame_keys.get(str(item["steps"][-1]["index"])) if item["steps"] else None
    return {"recipeId": rid, "frameKeys": frame_keys, "heroKey": hero or ""}
