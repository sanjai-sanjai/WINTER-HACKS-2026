import base64
import json

import pytest

from api import live
from common import deps
from conftest import body_of, http


class FakeBedrock:
    def __init__(self, text):
        self.text = text
        self.calls = []

    def converse(self, **kw):
        self.calls.append(kw)
        return {"output": {"message": {"content": [{"text": self.text}]}}}


class FakePolly:
    def __init__(self):
        self.calls = []

    def synthesize_speech(self, **kw):
        self.calls.append(kw)

        class Body:
            def read(self):
                return b"MP3DATA"

        return {"AudioStream": Body()}


@pytest.fixture
def bedrock(monkeypatch):
    def make(text):
        fb = FakeBedrock(text)
        monkeypatch.setattr(deps, "bedrock", lambda: fb)
        return fb
    monkeypatch.setenv("LIVE_MODEL_ID", "nova-lite")
    return make


def req(**over):
    r = {"frameJpegBase64": base64.b64encode(b"jpg").decode(), "transcriptDelta": "thoda sa ghee", "notes": [],
         "recentQuestions": [], "secondsSinceLastQuestion": 99, "elapsedSec": 30}
    r.update(over)
    return http(r)


def test_observe_returns_model_notes_and_question(bedrock):
    fb = bedrock(json.dumps({"notes": [{"text": "2 tbsp ghee", "kind": "ingredient"}], "ingredients": ["ghee"], "question": "Kitna ghee?"}))
    out = body_of(live.observe(req(), None))
    assert out == {"notes": [{"text": "2 tbsp ghee", "kind": "ingredient"}], "ingredients": ["ghee"], "question": "Kitna ghee?"}
    content = fb.calls[0]["messages"][0]["content"]
    assert any("image" in c for c in content)
    assert any("thoda sa ghee" in c.get("text", "") for c in content)


def test_observe_suppresses_question_under_30s(bedrock):
    bedrock(json.dumps({"notes": [], "ingredients": [], "question": "Kitna ghee?"}))
    assert body_of(live.observe(req(secondsSinceLastQuestion=12), None))["question"] is None


def test_observe_returns_empty_on_bad_model_output(bedrock):
    bedrock("I am not JSON")
    resp = live.observe(req(), None)
    assert resp["statusCode"] == 200
    assert body_of(resp) == {"notes": [], "ingredients": [], "question": None}


def test_observe_caps_notes_at_3_and_drops_bad_kinds(bedrock):
    notes = [{"text": f"n{i}", "kind": "tip"} for i in range(6)] + [{"text": "x", "kind": "weird"}]
    bedrock(json.dumps({"notes": notes, "ingredients": [f"i{i}" for i in range(9)], "question": None}))
    out = body_of(live.observe(req(), None))
    assert len(out["notes"]) == 3 and len(out["ingredients"]) == 5
    assert all(n["kind"] in {"ingredient", "technique", "answer", "tip"} for n in out["notes"])


def test_observe_survives_bedrock_error(monkeypatch):
    class Boom:
        def converse(self, **kw):
            raise RuntimeError("throttled")
    monkeypatch.setattr(deps, "bedrock", lambda: Boom())
    monkeypatch.setenv("LIVE_MODEL_ID", "m")
    assert body_of(live.observe(req(), None)) == {"notes": [], "ingredients": [], "question": None}


def test_speak_rejects_over_300_chars_with_400(monkeypatch):
    monkeypatch.setattr(deps, "polly", lambda: FakePolly())
    assert live.speak(http({"text": "a" * 301}), None)["statusCode"] == 400
    assert live.speak(http({"text": "  "}), None)["statusCode"] == 400


def test_speak_returns_base64_mp3_with_kajal(monkeypatch):
    fp = FakePolly()
    monkeypatch.setattr(deps, "polly", lambda: fp)
    resp = live.speak(http({"text": "Nani, kitna ghee?"}), None)
    assert resp["isBase64Encoded"] is True
    assert resp["headers"]["Content-Type"] == "audio/mpeg"
    assert base64.b64decode(resp["body"]) == b"MP3DATA"
    assert fp.calls[0] == {"Text": "Nani, kitna ghee?", "VoiceId": "Kajal", "Engine": "neural", "LanguageCode": "hi-IN", "OutputFormat": "mp3"}


def test_observe_keeps_only_food_in_ingredients(bedrock):
    bedrock(json.dumps({"notes": [], "question": None, "ingredients": [
        "Strainer", "Dal (Lentils)", "Pressure Cooker (Kooker)", "Ghee", "Metal Plate", "Kadhai"]}))
    out = body_of(live.observe(req(), None))
    assert out["ingredients"] == ["Dal (Lentils)", "Ghee"]


def test_observe_keeps_food_measured_in_vessels(bedrock):
    bedrock(json.dumps({"notes": [], "question": None, "ingredients": ["1 katori cheeni", "Sugar (1 cup)", "Steel Bowl"]}))
    assert body_of(live.observe(req(), None))["ingredients"] == ["1 katori cheeni", "Sugar (1 cup)"]


def test_prompt_asks_for_food_only_and_roman_hinglish_questions():
    assert "never vessels" in live.SYSTEM
    assert "Roman letters" in live.SYSTEM
