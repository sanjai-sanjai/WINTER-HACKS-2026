import json
import re

from common import deps

_FENCE = re.compile(r"```(?:json)?\s*(.*?)```", re.S)


def _first_balanced_object(text):
    """Return the first {...} span, respecting strings, or None."""
    start = text.find("{")
    while start != -1:
        depth, in_str, esc = 0, False, False
        for i in range(start, len(text)):
            ch = text[i]
            if in_str:
                if esc:
                    esc = False
                elif ch == "\\":
                    esc = True
                elif ch == '"':
                    in_str = False
            elif ch == '"':
                in_str = True
            elif ch == "{":
                depth += 1
            elif ch == "}":
                depth -= 1
                if depth == 0:
                    return text[start : i + 1]
        start = text.find("{", start + 1)
    return None


def parse_json_loose(text):
    """Models sometimes wrap JSON in prose or code fences. Return the first JSON object, or None."""
    if not text:
        return None
    candidates = [m.group(1) for m in _FENCE.finditer(text)] + [text]
    for c in candidates:
        span = _first_balanced_object(c)
        if span:
            try:
                value = json.loads(span)
            except json.JSONDecodeError:
                continue
            if isinstance(value, dict):
                return value
    return None


def image_block(jpeg_bytes):
    return {"image": {"format": "jpeg", "source": {"bytes": jpeg_bytes}}}


def converse(model_id, system, content_blocks, max_tokens=600, temperature=0.3):
    resp = deps.bedrock().converse(
        modelId=model_id,
        system=[{"text": system}],
        messages=[{"role": "user", "content": content_blocks}],
        inferenceConfig={"maxTokens": max_tokens, "temperature": temperature},
    )
    return "".join(c.get("text", "") for c in resp["output"]["message"]["content"])
