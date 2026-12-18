"""Ask Nani later: her answers replace estimates and vague steps, and the recipe version goes up."""
import json

from common import deps
from common.http import body, error, path, respond
from common.models import to_api
from pipeline import build_recipe


def _keep_frames(new_steps, old_steps):
    """Revised steps keep the photo of the old step that starts nearest to them."""
    out = []
    for s in new_steps:
        near = min(old_steps, key=lambda o: abs(float(o["startSec"]) - float(s["startSec"])), default=None)
        out.append({**s, "frameKey": near.get("frameKey", "") if near else ""})
    return out


def handler(event, _ctx):
    rid = path(event, "id")
    store = deps.store()
    item = store.get(rid)
    if not item:
        return error(404, "Recipe not found")
    given = [a for a in body(event).get("answers") or [] if isinstance(a, dict) and str(a.get("answer") or "").strip()]
    if not given:
        return error(400, "answers must not be empty")
    by_id = {q["id"]: q for q in item.get("openQuestions", [])}
    unknown = [a.get("id") for a in given if a.get("id") not in by_id]
    if unknown:
        return error(400, f"Unknown question ids: {unknown}")

    qa = [{"question": by_id[a["id"]]["questionEn"], "answer": str(a["answer"]).strip(), "stepIndex": by_id[a["id"]].get("stepIndex")} for a in given]
    answered = {a["id"] for a in given}
    fields = {
        "openQuestions": [q for q in item["openQuestions"] if q["id"] not in answered],
        "liveQA": item.get("liveQA", []) + [{"question": x["question"], "askedAtSec": None, "answer": x["answer"]} for x in qa],
        "version": int(item.get("version") or 0) + 1,
    }
    try:
        draft = build_recipe.validate_draft(build_recipe.revise_recipe(item, qa), item.get("durationSec") or 0)
        if not draft.steps:
            raise ValueError("revision lost all steps")
        data = json.loads(draft.model_dump_json())
        fields.update(description=data["description"], ingredients=data["ingredients"], steps=_keep_frames(data["steps"], item["steps"]))
    except Exception:
        # The agent failed: still keep her words, visibly, so nothing she said is lost.
        lines = "\n".join(f"• {x['question']} — “{x['answer']}”" for x in qa)
        fields["description"] = f"{item.get('description', '')}\n\n{item['teacher']['relation']}'s answers:\n{lines}".strip()
    store.update(rid, **fields)
    return respond(200, to_api(store.get(rid), deps.media(), "en"))
