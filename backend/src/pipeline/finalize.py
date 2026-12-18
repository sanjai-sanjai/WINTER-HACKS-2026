from common import deps


def handler(event, _ctx):
    rid = event["recipeId"]
    store = deps.store()
    item = store.get(rid)
    keys = event.get("frameKeys") or {}
    steps = [{**s, "frameKey": keys.get(str(s["index"]), s.get("frameKey", ""))} for s in item["steps"]]
    store.update(rid, steps=steps, heroKey=event.get("heroKey") or item.get("heroKey", ""), status="READY", stage="DONE", version=int(item.get("version") or 0) + 1, error=None)
    return {"recipeId": rid, "status": "READY"}
