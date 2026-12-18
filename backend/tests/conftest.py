import json
import pytest

from common import deps


class FakeStore:
    """In-memory stand-in for the DynamoDB RecipeStore."""

    def __init__(self):
        self.items = {}

    def create(self, item):
        self.items[item["id"]] = json.loads(json.dumps(item))

    def get(self, rid):
        it = self.items.get(rid)
        return json.loads(json.dumps(it)) if it else None

    def list(self):
        return sorted((json.loads(json.dumps(i)) for i in self.items.values()), key=lambda i: i["createdAt"], reverse=True)

    def update(self, rid, **fields):
        self.items[rid].update(json.loads(json.dumps(fields)))

    def put_translation(self, rid, lang, version, data):
        self.items[rid].setdefault("translations", {})[lang] = {"version": version, "data": data}

    def get_translation(self, rid, lang):
        return self.items[rid].get("translations", {}).get(lang)


class FakeMedia:
    def presign_put(self, key, content_type, expires=3600):
        return f"https://put/{key}?ct={content_type}"

    def presign_get(self, key, expires=86400):
        return f"https://get/{key}" if key else ""

    def get_bytes(self, key):
        return b"NANI-FRAME:" + key.encode()


class FakeSfn:
    def __init__(self):
        self.started = []

    def start_execution(self, **kw):
        self.started.append(kw)
        return {"executionArn": "arn:x"}


@pytest.fixture
def fakes(monkeypatch):
    store, media, sfn = FakeStore(), FakeMedia(), FakeSfn()
    monkeypatch.setattr(deps, "store", lambda: store)
    monkeypatch.setattr(deps, "media", lambda: media)
    monkeypatch.setattr(deps, "sfn", lambda: sfn)
    monkeypatch.setenv("STATE_MACHINE_ARN", "arn:sm")
    return store, media, sfn


def http(body=None, path=None, query=None, method="POST"):
    return {
        "requestContext": {"http": {"method": method}},
        "body": json.dumps(body) if body is not None else None,
        "pathParameters": path or {},
        "queryStringParameters": query,
    }


def body_of(resp):
    return json.loads(resp["body"])
