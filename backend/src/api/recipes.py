import json
import os
import uuid
from datetime import datetime, timezone

from common import deps
from common.http import body, error, path, query, respond
from common.models import new_recipe, to_api, to_summary


def create(event, _ctx):
    b = body(event)
    fields = [str(b.get(k, "")).strip() for k in ("dishName", "teacherName", "teacherRelation")]
    if not all(fields):
        return error(400, "dishName, teacherName and teacherRelation are required")
    mime = str(b.get("videoMime") or "video/webm")
    rid = uuid.uuid4().hex[:12]
    now = datetime.now(timezone.utc).isoformat()
    item = new_recipe(rid, *fields, mime, now)
    deps.store().create(item)
    m = deps.media()
    return respond(
        201,
        {
            "recipeId": rid,
            "videoUploadUrl": m.presign_put(item["videoKey"], mime),
            "teacherPhotoUploadUrl": m.presign_put(item["teacher"]["photoKey"], "image/jpeg"),
        },
    )


def finish(event, _ctx):
    rid = path(event, "id")
    store = deps.store()
    item = store.get(rid)
    if not item:
        return error(404, "Recipe not found")
    b = body(event)
    fields = {"status": "PROCESSING", "stage": "TRANSCRIBING", "error": None}
    # A retry sends empty live data: keep what Annapurna captured the first time.
    if b.get("liveNotes") or b.get("liveQA") or b.get("durationSec"):
        fields.update(liveNotes=b.get("liveNotes", []), liveQA=b.get("liveQA", []), durationSec=b.get("durationSec", 0))
    store.update(rid, **fields)
    deps.sfn().start_execution(
        stateMachineArn=os.environ["STATE_MACHINE_ARN"],
        name=f"{rid}-{uuid.uuid4().hex[:6]}",
        input=json.dumps({"recipeId": rid, "videoKey": item["videoKey"], "videoMime": item["videoMime"]}),
    )
    return respond(202, {"ok": True})


def list_(_event, _ctx):
    m = deps.media()
    return respond(200, [to_summary(i, m) for i in deps.store().list()])


def get(event, _ctx):
    rid = path(event, "id")
    item = deps.store().get(rid)
    if not item:
        return error(404, "Recipe not found")
    lang = query(event, "lang", "en") or "en"
    if lang != "en" and item.get("status") == "READY":
        from api.translate import translated_item

        item, lang = translated_item(item, lang)
    return respond(200, to_api(item, deps.media(), lang))
