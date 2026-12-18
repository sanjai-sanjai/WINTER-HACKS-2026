import importlib.util
import pathlib

spec = importlib.util.spec_from_file_location("tui", pathlib.Path(__file__).parents[1] / "scripts/translate_ui_strings.py")
tui = importlib.util.module_from_spec(spec)
spec.loader.exec_module(tui)


def test_protect_keeps_brand_words_and_placeholders():
    text = "Ask {name} later — Annapurna and Andaaz Se remember Nani's {n} steps"
    masked, keep = tui.protect(text)
    for w in ("Annapurna", "Andaaz Se", "Nani", "{name}", "{n}"):
        assert w not in masked
    fake_translated = masked.upper()
    assert tui.restore(fake_translated, keep) == "ASK {name} LATER — Annapurna AND Andaaz Se REMEMBER Nani'S {n} STEPS"


def test_translate_strings_uses_fn_and_keeps_keys():
    out = tui.translate_strings({"a": "Hello Annapurna", "b": "Step {n} of {total}"}, "hi", lambda texts, lang: [t + "!" for t in texts])
    assert out == {"a": "Hello Annapurna!", "b": "Step {n} of {total}!"}
