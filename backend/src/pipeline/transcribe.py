"""Batch Transcribe (hi-IN, handles Hinglish) for the full recording."""
import json
import os
import urllib.request
import uuid

from common import deps

MEDIA_FORMATS = {"video/webm": "webm", "video/mp4": "mp4", "video/quicktime": "mp4"}
PAUSE_SEC = 1.5


def job_name(rid):
    return f"andaaz-{rid}-{uuid.uuid4().hex[:8]}"


def start(event, _ctx):
    rid = event["recipeId"]
    deps.store().update(rid, stage="TRANSCRIBING")
    name = job_name(rid)
    bucket = os.environ["BUCKET_NAME"]
    deps.transcribe().start_transcription_job(
        TranscriptionJobName=name,
        LanguageCode="hi-IN",
        MediaFormat=MEDIA_FORMATS.get(str(event.get("videoMime", "")).split(";")[0], "mp4"),
        Media={"MediaFileUri": f"s3://{bucket}/{event['videoKey']}"},
    )
    # Transcribe keeps the output itself (it may run in another account); we fetch it by URI when done.
    return {"jobName": name}


def status(event, _ctx):
    job = deps.transcribe().get_transcription_job(TranscriptionJobName=event["jobName"])["TranscriptionJob"]
    out = {**event, "status": job["TranscriptionJobStatus"]}
    if out["status"] == "COMPLETED":
        out["transcriptUri"] = job["Transcript"]["TranscriptFileUri"]
    return out


def segments_from_transcribe(data):
    segs, cur = [], None
    for it in data.get("results", {}).get("items", []):
        word = it["alternatives"][0]["content"]
        if it["type"] == "punctuation":
            if cur:
                cur["text"] += word
                if word in ".?!।":
                    segs.append(cur)
                    cur = None
            continue
        start, end = float(it["start_time"]), float(it["end_time"])
        if cur and start - cur["endSec"] > PAUSE_SEC:
            segs.append(cur)
            cur = None
        if cur:
            cur["text"] += " " + word
            cur["endSec"] = end
        else:
            cur = {"startSec": start, "endSec": end, "text": word}
    if cur:
        segs.append(cur)
    return segs


def _fetch_json(uri):
    with urllib.request.urlopen(uri, timeout=30) as r:
        return json.loads(r.read())


def collect(event, _ctx):
    return {"segments": segments_from_transcribe(_fetch_json(event["transcriptUri"]))}
