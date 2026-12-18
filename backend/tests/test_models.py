from common.models import new_recipe, to_api, to_summary
from conftest import FakeMedia


def test_new_recipe_defaults():
    r = new_recipe("r1", "Halwa", "Kamla", "Nani", "video/webm", "2026-12-18T10:00:00Z")
    assert r["status"] == "UPLOADING"
    assert r["stage"] == "TRANSCRIBING"
    assert r["videoKey"] == "videos/r1"
    assert r["teacher"]["photoKey"] == "teachers/r1"
    assert r["version"] == 0 and r["steps"] == []


def test_recipe_to_api_camel_case_and_presigned_urls():
    r = new_recipe("r1", "Halwa", "Kamla", "Nani", "video/webm", "t")
    r["steps"] = [{"index": 1, "instruction": "x", "startSec": 0, "endSec": 5, "frameKey": "frames/r1/1.jpg", "originalWords": "", "visualCue": ""}]
    r["heroKey"] = "frames/r1/hero.jpg"
    out = to_api(r, FakeMedia(), "en")
    assert out["teacher"] == {"name": "Kamla", "relation": "Nani", "photoUrl": "https://get/teachers/r1"}
    assert out["videoUrl"] == "https://get/videos/r1"
    assert out["heroImageUrl"] == "https://get/frames/r1/hero.jpg"
    assert out["steps"][0]["frameUrl"] == "https://get/frames/r1/1.jpg"
    assert "frameKey" not in out["steps"][0]
    assert "liveNotes" not in out and "translations" not in out
    assert out["lang"] == "en"


def test_hero_falls_back_to_teacher_photo():
    r = new_recipe("r1", "Halwa", "Kamla", "Nani", "video/webm", "t")
    assert to_summary(r, FakeMedia())["heroImageUrl"] == "https://get/teachers/r1"


def test_new_recipe_has_empty_translations_map_for_nested_update():
    r = new_recipe("r1", "Halwa", "Kamla", "Nani", "video/webm", "t")
    assert r["translations"] == {}
    assert "translations" not in to_api(r, FakeMedia(), "en")
