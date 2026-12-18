from api import recipes
from conftest import body_of, http


def test_create_returns_presigned_urls_and_uploading_status(fakes):
    store, _, _ = fakes
    resp = recipes.create(http({"dishName": "Halwa", "teacherName": "Kamla", "teacherRelation": "Nani", "videoMime": "video/webm"}), None)
    assert resp["statusCode"] == 201
    b = body_of(resp)
    assert b["videoUploadUrl"].startswith("https://put/videos/")
    assert "ct=video/webm" in b["videoUploadUrl"]
    assert b["teacherPhotoUploadUrl"].startswith("https://put/teachers/")
    assert store.get(b["recipeId"])["status"] == "UPLOADING"


def test_create_rejects_missing_fields_400(fakes):
    assert recipes.create(http({"dishName": ""}), None)["statusCode"] == 400


def test_finish_sets_processing_and_starts_execution(fakes):
    store, _, sfn = fakes
    rid = body_of(recipes.create(http({"dishName": "H", "teacherName": "K", "teacherRelation": "Nani", "videoMime": "video/mp4"}), None))["recipeId"]
    notes = [{"id": "n1", "text": "ghee", "kind": "ingredient", "atSec": 3}]
    resp = recipes.finish(http({"liveNotes": notes, "liveQA": [], "durationSec": 300}, path={"id": rid}), None)
    assert resp["statusCode"] == 202
    item = store.get(rid)
    assert item["status"] == "PROCESSING" and item["stage"] == "TRANSCRIBING"
    assert item["liveNotes"] == notes and item["durationSec"] == 300
    started = sfn.started[0]
    assert started["stateMachineArn"] == "arn:sm"
    import json
    assert json.loads(started["input"]) == {"recipeId": rid, "videoKey": f"videos/{rid}", "videoMime": "video/mp4"}


def test_finish_retry_keeps_existing_live_notes(fakes):
    store, _, sfn = fakes
    rid = body_of(recipes.create(http({"dishName": "H", "teacherName": "K", "teacherRelation": "Nani", "videoMime": "video/mp4"}), None))["recipeId"]
    notes = [{"id": "n1", "text": "ghee", "kind": "ingredient", "atSec": 3}]
    recipes.finish(http({"liveNotes": notes, "liveQA": [], "durationSec": 300}, path={"id": rid}), None)
    store.update(rid, status="FAILED", error="boom")
    recipes.finish(http({"liveNotes": [], "liveQA": [], "durationSec": 0}, path={"id": rid}), None)
    item = store.get(rid)
    assert item["liveNotes"] == notes and item["durationSec"] == 300
    assert item["status"] == "PROCESSING" and item.get("error") is None
    assert len(sfn.started) == 2


def test_list_newest_first(fakes):
    store, _, _ = fakes
    from common.models import new_recipe
    store.create(new_recipe("a", "Old", "K", "Nani", "video/mp4", "2026-12-17T00:00:00Z"))
    store.create(new_recipe("b", "New", "K", "Nani", "video/mp4", "2026-12-18T00:00:00Z"))
    out = body_of(recipes.list_(http(method="GET"), None))
    assert [r["dishName"] for r in out] == ["New", "Old"]
    assert set(out[0]) == {"id", "dishName", "teacher", "heroImageUrl", "status", "createdAt"}


def test_get_unknown_returns_404(fakes):
    assert recipes.get(http(method="GET", path={"id": "nope"}), None)["statusCode"] == 404


def test_get_returns_api_shape(fakes):
    store, _, _ = fakes
    from common.models import new_recipe
    store.create(new_recipe("a", "Halwa", "K", "Nani", "video/mp4", "t"))
    out = body_of(recipes.get(http(method="GET", path={"id": "a"}), None))
    assert out["id"] == "a" and out["teacher"]["photoUrl"] == "https://get/teachers/a"
