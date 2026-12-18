import json

import pytest

from common import deps
from common.models import new_recipe
from pipeline import analyze_video, finalize, mark_failed
from pipeline.extract_frames import pick_frame_sec
from pipeline.mark_failed import friendly_error


def test_pick_frame_sec_midpoint():
    assert pick_frame_sec({"startSec": 10, "endSec": 30, "visualCue": "golden"}) == 20


def test_pick_frame_sec_until_uses_end():
    assert pick_frame_sec({"startSec": 10, "endSec": 30, "visualCue": "stir until thick"}) == 29
    assert pick_frame_sec({"startSec": 10, "endSec": 30, "visualCue": "jab tak gaadha na ho"}) == 29


def test_pick_frame_sec_never_negative():
    assert pick_frame_sec({"startSec": 0, "endSec": 0.5, "visualCue": "until"}) == 0


def test_friendly_error_video_too_long():
    msg = friendly_error("VideoTooLong", json.dumps({"errorMessage": "Video is longer than 12 minutes — please trim and try again"}))
    assert "12 minutes" in msg


def test_friendly_error_transcribe_failed():
    assert "hear" in friendly_error("States.TaskFailed", "TranscriptionJob FAILED")


def test_friendly_error_unknown_is_generic():
    assert friendly_error("Weird", "boom") == "Something went wrong while writing the recipe. Please try again."


def test_finalize_sets_ready_done_version1(fakes):
    store, _, _ = fakes
    r = new_recipe("r1", "H", "K", "Nani", "video/mp4", "t")
    r["steps"] = [{"index": 1, "instruction": "a", "startSec": 0, "endSec": 5, "originalWords": "", "visualCue": ""},
                  {"index": 2, "instruction": "b", "startSec": 5, "endSec": 9, "originalWords": "", "visualCue": ""}]
    r["status"] = "PROCESSING"
    store.create(r)
    finalize.handler({"recipeId": "r1", "frameKeys": {"1": "frames/r1/1.jpg", "2": "frames/r1/2.jpg"}, "heroKey": "frames/r1/hero.jpg"}, None)
    item = store.get("r1")
    assert item["status"] == "READY" and item["stage"] == "DONE" and item["version"] == 1
    assert [s["frameKey"] for s in item["steps"]] == ["frames/r1/1.jpg", "frames/r1/2.jpg"]
    assert item["heroKey"] == "frames/r1/hero.jpg"


def test_mark_failed_sets_status_failed(fakes):
    store, _, _ = fakes
    store.create(new_recipe("r1", "H", "K", "Nani", "video/mp4", "t"))
    mark_failed.handler({"recipeId": "r1", "error": {"Error": "VideoTooLong", "Cause": json.dumps({"errorMessage": "Video is longer than 12 minutes — please trim and try again"})}}, None)
    item = store.get("r1")
    assert item["status"] == "FAILED" and "12 minutes" in item["error"]


class FakeBedrock:
    def __init__(self, text):
        self.text, self.calls = text, []

    def converse(self, **kw):
        self.calls.append(kw)
        return {"output": {"message": {"content": [{"text": self.text}]}}}


def test_analyze_video_rejects_over_12_minutes(fakes, monkeypatch):
    store, _, _ = fakes
    r = new_recipe("r1", "H", "K", "Nani", "video/webm", "t")
    r["durationSec"] = 13 * 60
    store.create(r)
    with pytest.raises(analyze_video.VideoTooLong):
        analyze_video.handler({"recipeId": "r1", "videoKey": "videos/r1", "videoMime": "video/webm"}, None)


def test_analyze_video_sends_s3_video_and_returns_steps(fakes, monkeypatch):
    store, _, _ = fakes
    r = new_recipe("r1", "H", "K", "Nani", "video/webm", "t")
    r["durationSec"] = 300
    store.create(r)
    fb = FakeBedrock('{"steps":[{"startSec":0,"endSec":40,"action":"grating carrots","visualCue":"fine shreds","ingredientsSeen":["carrot"]}]}')
    monkeypatch.setattr(deps, "bedrock", lambda: fb)
    monkeypatch.setenv("VIDEO_MODEL_ID", "nova-pro")
    monkeypatch.setenv("BUCKET_NAME", "bkt")
    out = analyze_video.handler({"recipeId": "r1", "videoKey": "videos/r1", "videoMime": "video/webm"}, None)
    assert out["durationSec"] == 300 and out["videoSteps"][0]["action"] == "grating carrots"
    video = next(c["video"] for c in fb.calls[0]["messages"][0]["content"] if "video" in c)
    assert video == {"format": "webm", "source": {"s3Location": {"uri": "s3://bkt/videos/r1"}}}
    assert store.get("r1")["stage"] == "WATCHING"


def test_analyze_video_without_steps_retries_then_lets_the_recipe_come_from_her_words(fakes, monkeypatch):
    store, _, _ = fakes
    r = new_recipe("r1", "H", "K", "Nani", "video/mp4", "t")
    r["durationSec"] = 60
    store.create(r)
    fake = FakeBedrock("sorry")
    monkeypatch.setattr(deps, "bedrock", lambda: fake)
    monkeypatch.setenv("VIDEO_MODEL_ID", "m")
    monkeypatch.setenv("BUCKET_NAME", "bkt")
    out = analyze_video.handler({"recipeId": "r1", "videoKey": "videos/r1", "videoMime": "video/mp4"}, None)
    assert out["videoSteps"] == []
    assert len(fake.calls) == 2


def test_pipeline_stage_names_match_frontend_contract():
    import pathlib
    import re
    ts = (pathlib.Path(__file__).parents[2] / "frontend/src/api/types.ts").read_text(encoding="utf8")
    allowed = set(re.search(r"PipelineStage = (.*)", ts).group(1).replace("'", "").replace(" ", "").split("|"))
    src = "".join(p.read_text(encoding="utf8") for p in (pathlib.Path(__file__).parents[1] / "src").rglob("*.py"))
    used = set(re.findall(r'stage="([A-Z]+)"', src))
    assert used and used <= allowed, used - allowed


def test_no_cooking_seen_gets_a_message_saying_what_to_film():
    import json as _json

    from pipeline.mark_failed import friendly_error

    cause = _json.dumps({"errorMessage": "Video analysis returned no steps", "errorType": "NoCookingSeen"})
    msg = friendly_error("NoCookingSeen", cause)
    assert "couldn't see any cooking" in msg
    assert "pan" in msg
