"""Recipe items are stored as camelCase dicts; S3 keys are turned into presigned URLs on the way out."""

SUMMARY_FIELDS = ("id", "dishName", "teacher", "heroImageUrl", "status", "createdAt")
INTERNAL_FIELDS = ("liveNotes", "liveQA", "translations", "videoKey", "videoMime", "heroKey", "transcriptKey", "durationSec")


def new_recipe(rid, dish_name, teacher_name, teacher_relation, video_mime, created_at):
    return {
        "id": rid,
        "dishName": dish_name,
        "teacher": {"name": teacher_name, "relation": teacher_relation, "photoKey": f"teachers/{rid}"},
        "videoKey": f"videos/{rid}",
        "videoMime": video_mime,
        "heroKey": "",
        "status": "UPLOADING",
        "stage": "TRANSCRIBING",
        "description": "",
        "ingredients": [],
        "steps": [],
        "openQuestions": [],
        "liveNotes": [],
        "liveQA": [],
        "durationSec": 0,
        "version": 0,
        "translations": {},
        "createdAt": created_at,
    }


def _teacher(item, media):
    t = item["teacher"]
    return {"name": t["name"], "relation": t["relation"], "photoUrl": media.presign_get(t.get("photoKey", ""))}


def _hero(item, media):
    return media.presign_get(item.get("heroKey") or item["teacher"].get("photoKey", ""))


def to_summary(item, media):
    return {
        "id": item["id"],
        "dishName": item["dishName"],
        "teacher": _teacher(item, media),
        "heroImageUrl": _hero(item, media),
        "status": item["status"],
        "createdAt": item["createdAt"],
    }


def to_api(item, media, lang="en"):
    out = {k: v for k, v in item.items() if k not in INTERNAL_FIELDS}
    out.update(to_summary(item, media))
    out["videoUrl"] = media.presign_get(item.get("videoKey", ""))
    out["steps"] = [
        {**{k: v for k, v in s.items() if k != "frameKey"}, "frameUrl": media.presign_get(s.get("frameKey", ""))}
        for s in item.get("steps", [])
    ]
    out["lang"] = lang
    return out
