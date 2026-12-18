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
