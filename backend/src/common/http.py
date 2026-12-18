import base64
import json

HEADERS = {"Content-Type": "application/json"}


def respond(status, body):
    return {"statusCode": status, "headers": HEADERS, "body": json.dumps(body, ensure_ascii=False)}


def error(status, message):
    return respond(status, {"error": message})


def body(event):
    raw = event.get("body") or "{}"
    if event.get("isBase64Encoded"):
        raw = base64.b64decode(raw).decode()
    try:
        data = json.loads(raw)
    except json.JSONDecodeError:
        return {}
    return data if isinstance(data, dict) else {}


def path(event, name):
    return (event.get("pathParameters") or {}).get(name, "")


def query(event, name, default=None):
    return (event.get("queryStringParameters") or {}).get(name, default)
