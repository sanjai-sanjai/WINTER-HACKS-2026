import base64
import json

import pytest

from api import compare
from common import deps
from common.models import new_recipe
from conftest import body_of, http

FALLBACK = "I could not see clearly — hold the camera closer to the pan."


class FakeBedrock:
    def __init__(self, text):
        self.text, self.calls = text, []

    def converse(self, **kw):
        self.calls.append(kw)
        return {"output": {"message": {"content": [{"text": self.text}]}}}


@pytest.fixture
def setup(fakes, monkeypatch):
    store, _, _ = fakes
    r = new_recipe("r1", "Halwa", "K", "Nani", "video/mp4", "t")
    r["status"] = "READY"
    r["steps"] = [{"index": 1, "instruction": "Roast carrots in ghee", "startSec": 0, "endSec": 60, "originalWords": "", "visualCue": "darker orange, glossy", "frameKey": "frames/r1/1.jpg"}]
    store.create(r)
    monkeypatch.setenv("LIVE_MODEL_ID", "nova-lite")

    def use(text):
        fb = FakeBedrock(text)
        monkeypatch.setattr(deps, "bedrock", lambda: fb)
        return fb
    return use


def req(photo=b"MYPAN", index="1"):
    return http({"photoJpegBase64": base64.b64encode(photo).decode()}, path={"id": "r1", "index": index})


def test_compare_rejects_large_photo_413(setup):
    setup("{}")
    assert compare.handler(req(b"x" * (1_500_001)), None)["statusCode"] == 413


def test_compare_sends_both_images_and_returns_verdict(setup):
    fb = setup(json.dumps({"verdict": "not_yet", "advice": "Hers is darker brown. Cook 3–4 more minutes."}))
    out = body_of(compare.handler(req(), None))
    assert out == {"verdict": "not_yet", "advice": "Hers is darker brown. Cook 3–4 more minutes."}
    imgs = [c["image"]["source"]["bytes"] for c in fb.calls[0]["messages"][0]["content"] if "image" in c]
    assert imgs == [b"NANI-FRAME:frames/r1/1.jpg", b"MYPAN"]
    assert "darker orange, glossy" in json.dumps([c.get("text", "") for c in fb.calls[0]["messages"][0]["content"]])


def test_compare_fallback_on_bad_model_output(setup):
    setup("hmm I think it is fine")
    assert body_of(compare.handler(req(), None)) == {"verdict": "not_yet", "advice": FALLBACK}


def test_compare_verdict_must_be_enum(setup):
    setup(json.dumps({"verdict": "perfect", "advice": "Great"}))
    assert body_of(compare.handler(req(), None)) == {"verdict": "not_yet", "advice": FALLBACK}


def test_compare_advice_trimmed_to_two_sentences(setup):
    setup(json.dumps({"verdict": "looks_right", "advice": "Looks like hers. Move on. Also stir. And more."}))
    assert body_of(compare.handler(req(), None))["advice"] == "Looks like hers. Move on."


def test_compare_unknown_step_404(setup):
    setup("{}")
    assert compare.handler(req(index="9"), None)["statusCode"] == 404
