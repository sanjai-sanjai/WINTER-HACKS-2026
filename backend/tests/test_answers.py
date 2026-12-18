import pytest

from api import answers
from common.models import new_recipe
from conftest import body_of, http
from pipeline import build_recipe
from pipeline.build_recipe import RecipeDraft


@pytest.fixture
def store(fakes):
    store, _, _ = fakes
    r = new_recipe("r1", "Halwa", "K", "Nani", "video/mp4", "t")
    r.update(status="READY", version=1, description="d",
             ingredients=[{"name": "Milk", "quantity": "about 1 litre", "isEstimate": True, "originalWords": "doodh"}],
             steps=[{"index": 1, "instruction": "Boil milk", "startSec": 0, "endSec": 60, "originalWords": "", "visualCue": "", "frameKey": "frames/r1/1.jpg"}],
             openQuestions=[{"id": "q1", "stepIndex": 1, "questionHi": "Kitni der?", "questionEn": "How long should the milk cook?"},
                            {"id": "q2", "stepIndex": None, "questionHi": "Kitni cheeni?", "questionEn": "How much sugar?"}])
    store.create(r)
    return store


def test_answers_bumps_version_and_removes_answered(store, monkeypatch):
    seen = {}

    def fake_revise(item, qa):
        seen["qa"] = qa
        return RecipeDraft.model_validate({
            "description": "d2",
            "ingredients": [{"name": "Milk", "quantity": "1 litre", "isEstimate": False, "originalWords": "doodh"}],
            "steps": [{"index": 1, "instruction": "Boil milk for 20 minutes", "startSec": 0, "endSec": 60, "originalWords": "", "visualCue": ""}],
            "openQuestions": [],
        })

    monkeypatch.setattr(build_recipe, "revise_recipe", fake_revise)
    resp = answers.handler(http({"answers": [{"id": "q1", "answer": "bees minute"}]}, path={"id": "r1"}), None)
    assert resp["statusCode"] == 200
    out = body_of(resp)
    assert out["version"] == 2
    assert [q["id"] for q in out["openQuestions"]] == ["q2"]
    assert out["steps"][0]["instruction"] == "Boil milk for 20 minutes"
    assert out["steps"][0]["frameUrl"] == "https://get/frames/r1/1.jpg"
    assert seen["qa"] == [{"question": "How long should the milk cook?", "answer": "bees minute", "stepIndex": 1}]


def test_answers_unknown_question_id_400(store):
    assert answers.handler(http({"answers": [{"id": "q9", "answer": "x"}]}, path={"id": "r1"}), None)["statusCode"] == 400


def test_answers_empty_list_400(store):
    assert answers.handler(http({"answers": []}, path={"id": "r1"}), None)["statusCode"] == 400


def test_answers_agent_failure_still_saves_answer(store, monkeypatch):
    def boom(item, qa):
        raise RuntimeError("throttled")
    monkeypatch.setattr(build_recipe, "revise_recipe", boom)
    out = body_of(answers.handler(http({"answers": [{"id": "q2", "answer": "ek katori"}]}, path={"id": "r1"}), None))
    assert [q["id"] for q in out["openQuestions"]] == ["q1"]
    assert out["version"] == 2
    assert any("ek katori" in i.get("originalWords", "") or "ek katori" in i["quantity"] for i in out["ingredients"]) or "ek katori" in out["description"]
