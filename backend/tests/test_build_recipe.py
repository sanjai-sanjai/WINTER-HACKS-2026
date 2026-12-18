import pytest

from common.models import new_recipe
from pipeline import build_recipe
from pipeline.build_recipe import RecipeDraft, validate_draft


def draft(**over):
    d = {
        "description": "Nani's halwa",
        "ingredients": [{"name": "Ghee", "quantity": "2 tbsp", "isEstimate": False, "originalWords": "thoda sa ghee"}],
        "steps": [
            {"index": 7, "instruction": "Roast", "startSec": 100, "endSec": 900, "originalWords": "", "visualCue": "golden"},
            {"index": 3, "instruction": "Grate", "startSec": -5, "endSec": 60, "originalWords": "ghis lo", "visualCue": "fine"},
        ],
        "openQuestions": [{"stepIndex": 1, "questionHi": "Kitni der?", "questionEn": "How long?"}],
    }
    d.update(over)
    return RecipeDraft.model_validate(d)


def test_validate_clamps_and_renumbers():
    out = validate_draft(draft(), 600)
    assert [(s.index, s.instruction, s.startSec, s.endSec) for s in out.steps] == [(1, "Grate", 0, 60), (2, "Roast", 100, 600)]
    assert [q.id for q in out.openQuestions] == ["q1"]


def test_validate_drops_zero_length_steps():
    d = draft(steps=[{"index": 1, "instruction": "A", "startSec": 10, "endSec": 10, "originalWords": "", "visualCue": ""},
                     {"index": 2, "instruction": "B", "startSec": 700, "endSec": 800, "originalWords": "", "visualCue": ""},
                     {"index": 3, "instruction": "C", "startSec": 20, "endSec": 40, "originalWords": "", "visualCue": ""}])
    assert [s.instruction for s in validate_draft(d, 600).steps] == ["C"]


def test_validate_forces_estimate_on_vague_quantity():
    d = draft(ingredients=[
        {"name": "Ghee", "quantity": "about 2 tbsp", "isEstimate": False, "originalWords": ""},
        {"name": "Sugar", "quantity": "thoda sa (≈ 1 cup)", "isEstimate": False, "originalWords": ""},
        {"name": "Elaichi", "quantity": "andaaz se", "isEstimate": False, "originalWords": ""},
        {"name": "Milk", "quantity": "1 litre", "isEstimate": False, "originalWords": ""},
    ])
    assert [i.isEstimate for i in validate_draft(d, 600).ingredients] == [True, True, True, False]


@pytest.fixture
def recipe_item(fakes):
    store, _, _ = fakes
    r = new_recipe("r1", "Gajar ka Halwa", "Kamla", "Nani", "video/mp4", "t")
    r["durationSec"] = 600
    r["liveNotes"] = [{"id": "n1", "text": "2 tbsp ghee", "kind": "ingredient", "atSec": 30}]
    store.create(r)
    return store


def test_handler_saves_draft_and_sets_writing_stage(recipe_item, monkeypatch):
    seen = {}

    def fake_agent(ctx):
        seen.update(ctx)
        return draft()

    monkeypatch.setattr(build_recipe, "run_agent", fake_agent)
    out = build_recipe.handler({"recipeId": "r1", "segments": [{"startSec": 0, "endSec": 5, "text": "thoda sa ghee"}], "videoSteps": [{"startSec": 0, "endSec": 60, "action": "grating"}]}, None)
    item = recipe_item.get("r1")
    assert item["stage"] == "WRITING"
    assert [s["instruction"] for s in item["steps"]] == ["Grate", "Roast"]
    assert item["steps"][0]["frameKey"] == ""
    assert item["openQuestions"][0] == {"id": "q1", "stepIndex": 1, "questionHi": "Kitni der?", "questionEn": "How long?"}
    assert item["description"] == "Nani's halwa"
    assert out == {"recipeId": "r1", "stepCount": 2}
    assert seen["dishName"] == "Gajar ka Halwa" and seen["liveNotes"][0]["text"] == "2 tbsp ghee"
    assert seen["segments"][0]["text"] == "thoda sa ghee"


def test_handler_raises_on_empty_steps(recipe_item, monkeypatch):
    monkeypatch.setattr(build_recipe, "run_agent", lambda ctx: draft(steps=[]))
    with pytest.raises(ValueError):
        build_recipe.handler({"recipeId": "r1", "segments": [], "videoSteps": []}, None)
