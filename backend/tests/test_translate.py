from api import recipes, translate
from common import deps
from common.models import new_recipe
from conftest import body_of, http


def item(version=1):
    r = new_recipe("r1", "Gajar ka Halwa", "Kamla", "Nani", "video/mp4", "t")
    r.update(status="READY", version=version, description="Nani's winter halwa.",
             ingredients=[{"name": "Ghee", "quantity": "about 2 tbsp", "isEstimate": True, "originalWords": "thoda sa ghee"}],
             steps=[{"index": 1, "instruction": "Roast the carrots", "startSec": 0, "endSec": 9, "originalWords": "bhuno achhe se", "visualCue": "darker orange", "frameKey": "frames/r1/1.jpg"}],
             openQuestions=[{"id": "q1", "stepIndex": 1, "questionHi": "Kitni der?", "questionEn": "How long?"}])
    return r


def upper(texts, lang):
    return [f"{lang}:{t.upper()}" for t in texts]


def test_original_words_not_translated():
    out = translate.translate_recipe(item(), "ta", upper)
    assert out["ingredients"][0] == {"name": "ta:GHEE", "quantity": "ta:ABOUT 2 TBSP", "isEstimate": True, "originalWords": "thoda sa ghee"}
    s = out["steps"][0]
    assert (s["instruction"], s["visualCue"], s["originalWords"], s["frameKey"]) == ("ta:ROAST THE CARROTS", "ta:DARKER ORANGE", "bhuno achhe se", "frames/r1/1.jpg")
    q = out["openQuestions"][0]
    assert (q["questionEn"], q["questionHi"]) == ("ta:HOW LONG?", "Kitni der?")
    assert out["dishName"] == "ta:GAJAR KA HALWA" and out["description"] == "ta:NANI'S WINTER HALWA."
    assert out["teacher"]["name"] == "Kamla"


def test_delimiter_roundtrip_keeps_order():
    calls = []

    class FakeTranslate:
        def translate_text(self, Text, SourceLanguageCode, TargetLanguageCode):
            calls.append(Text)
            return {"TranslatedText": Text.replace("a", "A")}

    texts = ["one a", "two\nlines a", "", "three a"]
    assert translate.aws_translate_fn(FakeTranslate())(texts, "hi") == ["one A", "two\nlines A", "", "three A"]
    assert len(calls) == 1 and translate.DELIM in calls[0]


def test_delimiter_lost_falls_back_to_one_by_one():
    class Mangler:
        def translate_text(self, Text, SourceLanguageCode, TargetLanguageCode):
            return {"TranslatedText": Text.replace(translate.DELIM, " ") + "!"}

    assert translate.aws_translate_fn(Mangler())(["x", "y"], "hi") == ["x!", "y!"]


def test_cache_used_when_version_matches(fakes, monkeypatch):
    store, _, _ = fakes
    store.create(item(version=3))
    n = {"calls": 0}

    def fn(texts, lang):
        n["calls"] += 1
        return upper(texts, lang)

    monkeypatch.setattr(translate, "default_translate_fn", lambda: fn)
    a = body_of(recipes.get(http(method="GET", path={"id": "r1"}, query={"lang": "ta"}), None))
    b = body_of(recipes.get(http(method="GET", path={"id": "r1"}, query={"lang": "ta"}), None))
    assert a["dishName"] == b["dishName"] == "ta:GAJAR KA HALWA"
    assert a["lang"] == "ta" and a["steps"][0]["frameUrl"] == "https://get/frames/r1/1.jpg"
    assert n["calls"] == 1


def test_cache_refreshed_when_version_changes(fakes, monkeypatch):
    store, _, _ = fakes
    store.create(item(version=3))
    monkeypatch.setattr(translate, "default_translate_fn", lambda: upper)
    recipes.get(http(method="GET", path={"id": "r1"}, query={"lang": "ta"}), None)
    store.update("r1", version=4, dishName="Gajar Halwa")
    out = body_of(recipes.get(http(method="GET", path={"id": "r1"}, query={"lang": "ta"}), None))
    assert out["dishName"] == "ta:GAJAR HALWA"


def test_translate_failure_returns_english(fakes, monkeypatch):
    store, _, _ = fakes
    store.create(item())

    def boom(texts, lang):
        raise RuntimeError("down")

    monkeypatch.setattr(translate, "default_translate_fn", lambda: boom)
    out = body_of(recipes.get(http(method="GET", path={"id": "r1"}, query={"lang": "ta"}), None))
    assert out["dishName"] == "Gajar ka Halwa" and out["lang"] == "en"
