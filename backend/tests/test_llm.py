from common.llm import parse_json_loose


def test_parse_json_loose_handles_fenced_and_prose():
    text = 'Sure! Here you go:\n```json\n{"notes": [{"text": "ghee", "kind": "ingredient"}], "question": null}\n```\nHope it helps {not json}'
    assert parse_json_loose(text) == {"notes": [{"text": "ghee", "kind": "ingredient"}], "question": None}


def test_parse_json_loose_handles_braces_inside_strings():
    assert parse_json_loose('x {"a": "has } brace", "b": 1} y') == {"a": "has } brace", "b": 1}


def test_parse_json_loose_returns_none_on_garbage():
    assert parse_json_loose("no json here") is None
    assert parse_json_loose('{"broken": ') is None
    assert parse_json_loose("") is None


def test_converse_repeats_the_instructions_inside_the_user_turn(monkeypatch):
    """Nova 2 Lite ignores the system prompt when a video is attached, so the rules must ride in the message too."""
    from common import deps, llm

    calls = []

    class Fake:
        def converse(self, **kw):
            calls.append(kw)
            return {"output": {"message": {"content": [{"text": "{}"}]}}}

    monkeypatch.setattr(deps, "bedrock", lambda: Fake())
    video = {"video": {"format": "mp4", "source": {"s3Location": {"uri": "s3://b/v"}}}}
    llm.converse("m", "RULES: reply with JSON steps", [video, {"text": "Dish: halwa"}])
    content = calls[0]["messages"][0]["content"]
    assert content[0] == video
    assert "RULES: reply with JSON steps" in content[-1]["text"]
    assert "Dish: halwa" in content[-1]["text"]
