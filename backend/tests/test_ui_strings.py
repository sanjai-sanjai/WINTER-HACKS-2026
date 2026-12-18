import importlib.util
import pathlib

spec = importlib.util.spec_from_file_location("tui", pathlib.Path(__file__).parents[1] / "scripts/translate_ui_strings.py")
tui = importlib.util.module_from_spec(spec)
spec.loader.exec_module(tui)


def test_protect_wraps_brand_words_and_placeholders_as_no_translate_html():
    html = tui.protect("Ask {name} & Annapurna — {n} steps")
    assert '<span translate="no">{name}</span>' in html
    assert '<span translate="no">Annapurna</span>' in html
    assert "&amp;" in html


def test_restore_strips_spans_and_unescapes():
    translated = 'पूछो <span translate="no">{name}</span> &amp; <span translate="no">Annapurna</span>'
    assert tui.restore(translated) == "पूछो {name} & Annapurna"


def test_translate_strings_routes_protected_text_through_html_mode():
    plain, html = [], []

    def plain_fn(texts, lang):
        plain.extend(texts)
        return [t + "!" for t in texts]

    def html_fn(doc, lang):
        html.append(doc)
        return doc.replace("Step", "Kadam")

    out = tui.translate_strings({"a": "Hello", "b": "Step {n} of {total}"}, "hi", plain_fn, html_fn)
    assert out == {"a": "Hello!", "b": "Kadam {n} of {total}"}
    assert plain == ["Hello"] and len(html) == 1


def test_keeps_valid_candidate():
    assert tui.choose("Step {n} of {total} with Annapurna", "{total} में से चरण {n}, Annapurna के साथ", "fallback") == "{total} में से चरण {n}, Annapurna के साथ"


def test_falls_back_when_placeholder_or_brand_lost():
    assert tui.choose("Step {n} of {total}", "चरण {n}", "fb") == "fb"
    assert tui.choose("Hi Annapurna", "नमस्ते अन्नपूर्णा", "fb") == "fb"
    assert tui.choose("Hi Annapurna", None, "fb") == "fb"
