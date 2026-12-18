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


def test_validate_repairs_bad_timings_instead_of_dropping_steps():
    d = draft(steps=[{"index": 1, "instruction": "A", "startSec": 10, "endSec": 10, "originalWords": "", "visualCue": ""},
                     {"index": 2, "instruction": "B", "startSec": 700, "endSec": 800, "originalWords": "", "visualCue": ""},
                     {"index": 3, "instruction": "C", "startSec": 20, "endSec": 40, "originalWords": "", "visualCue": ""},
                     {"index": 4, "instruction": "  ", "startSec": 50, "endSec": 60, "originalWords": "", "visualCue": ""}])
    out = validate_draft(d, 600).steps
    assert [(s.index, s.instruction, s.startSec, s.endSec) for s in out] == [(1, "A", 10, 20), (2, "C", 20, 40), (3, "B", 599, 600)]


def test_validate_keeps_steps_that_all_share_one_moment():
    """A 20 s clip where the model stamped every step at 3 s must still give a recipe."""
    d = draft(steps=[{"index": i, "instruction": t, "startSec": 3, "endSec": 3, "originalWords": "", "visualCue": ""} for i, t in enumerate("XYZ")])
    out = validate_draft(d, 20).steps
    assert [s.instruction for s in out] == ["X", "Y", "Z"]
    assert all(0 <= s.startSec < s.endSec <= 20 for s in out)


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


CTX = {
    "dishName": "halwaa",
    "teacher": {"relation": "Nani", "name": "Kamla"},
    "durationSec": 51.0,
    "segments": [{"startSec": 2.7, "endSec": 12.1, "text": "टेक सिक्स तो सेवेन कैरेट्स"}],
    "videoSteps": [{"startSec": 0, "endSec": 7, "action": "peels the carrots", "visualCue": "peeled", "ingredientsSeen": ["carrot"]}],
    "liveNotes": [{"atSec": 20, "kind": "technique", "text": "roast the cashews"}],
    "liveQA": [{"question": "Kitna doodh?", "answer": "aadha litre"}],
}


def test_prompt_carries_everything_she_said_and_did_so_nothing_is_invented():
    p = build_recipe.build_prompt(CTX)
    assert "टेक सिक्स तो सेवेन कैरेट्स" in p and "[3s]" in p
    assert "peels the carrots" in p
    assert "roast the cashews" in p and "aadha litre" in p
    assert "51 seconds" in p
    assert "only" in p.lower() and "invent" in p.lower()
    assert "roman letters" in p.lower()


def test_falls_back_to_plain_json_when_structured_output_fails(monkeypatch):
    def broken(_ctx, _prompt):
        raise ValueError("No valid tool use or tool use input was found in the Bedrock response.")

    reply = '```json\n{"description":"Nani\'s halwa","ingredients":[{"name":"Carrots","quantity":"6-7","isEstimate":false,"originalWords":"six to seven carrots"}],"steps":[{"index":1,"instruction":"Peel the carrots","startSec":0,"endSec":7}]}\n```'
    monkeypatch.setattr(build_recipe, "_agent_draft", broken)
    monkeypatch.setattr(build_recipe, "converse", lambda *a, **k: reply)
    monkeypatch.setenv("AGENT_MODEL_ID", "m")
    d = build_recipe.run_agent(CTX)
    assert d.ingredients[0].name == "Carrots"
    assert d.steps[0].instruction == "Peel the carrots"


def test_blank_fields_from_the_model_do_not_throw_the_recipe_away():
    d = RecipeDraft.model_validate({
        "description": None,
        "ingredients": [{"name": "Cashews", "quantity": None, "isEstimate": None, "originalWords": None}],
        "steps": [{"index": 1, "instruction": "Roast cashews", "startSec": "13", "endSec": 20, "originalWords": None, "visualCue": None}],
        "openQuestions": None,
    })
    assert d.ingredients[0].quantity == "as needed"
    assert d.ingredients[0].isEstimate is True
    assert d.steps[0].visualCue == "" and d.steps[0].startSec == 13.0
    assert d.openQuestions == [] and d.description == ""


def test_missing_amounts_get_a_typical_estimate(monkeypatch):
    d = RecipeDraft.model_validate({
        "description": "x",
        "ingredients": [
            {"name": "carrots", "quantity": "6 to 7", "isEstimate": False},
            {"name": "milk", "quantity": "unknown", "isEstimate": False},
            {"name": "cashews", "quantity": "as needed", "isEstimate": True},
            {"name": "raisins", "quantity": "roasted", "isEstimate": False},
            {"name": "ghee", "quantity": "a handful", "isEstimate": True},
        ],
        "steps": [],
    })
    asked = []

    def fake(model, system, content, **kw):
        asked.append(content[0]["text"])
        return '{"milk": "about 1/2 litre", "cashews": "about 10", "raisins": "about 1 tbsp"}'

    monkeypatch.setattr(build_recipe, "converse", fake)
    monkeypatch.setenv("AGENT_MODEL_ID", "m")
    out = build_recipe.fill_estimates(d, "Gajar ka Halwa")
    q = {i.name: (i.quantity, i.isEstimate) for i in out.ingredients}
    assert q == {"carrots": ("6 to 7", False), "milk": ("about 1/2 litre", True), "cashews": ("about 10", True),
                 "raisins": ("about 1 tbsp", True), "ghee": ("a handful", True)}
    assert "milk" in asked[0] and "carrots" not in asked[0].split("Ingredients:")[-1]
