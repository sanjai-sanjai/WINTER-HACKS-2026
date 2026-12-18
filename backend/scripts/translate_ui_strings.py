"""Translate frontend/src/i18n/strings/en.json into every UI language with Amazon Translate.

Run (needs AWS credentials for an account where Translate is enabled):
    AWS_PROFILE=default backend/.venv/Scripts/python backend/scripts/translate_ui_strings.py [lang ...]
Brand words and {placeholders} go through Translate's HTML mode inside <span translate="no">, so they come back unchanged.
"""
import html as htmllib
import json
import os
import pathlib
import re
import sys

KEEP = ["Andaaz Se", "Annapurna", "Nani", "Dadi"]
LANGS = ["hi", "bn", "gu", "kn", "ml", "mr", "pa", "ta", "te", "ur"]
_PATTERN = re.compile(r"\{[a-zA-Z]+\}|" + "|".join(re.escape(w) for w in KEEP))
_SPAN = re.compile(r'<span translate="no">(.*?)</span>', re.S)


def protect(text):
    out, last = [], 0
    for m in _PATTERN.finditer(text):
        out.append(htmllib.escape(text[last : m.start()], quote=False))
        out.append(f'<span translate="no">{m.group(0)}</span>')
        last = m.end()
    out.append(htmllib.escape(text[last:], quote=False))
    return "".join(out)


def restore(translated_html):
    return htmllib.unescape(_SPAN.sub(lambda m: m.group(1), translated_html)).strip()


def _keeps(original, candidate):
    return sorted(_PATTERN.findall(original)) == sorted(_PATTERN.findall(candidate))


def choose(original, candidate, fallback):
    """Use the natural (LLM) translation only if every brand word and {placeholder} survived."""
    return candidate if isinstance(candidate, str) and candidate.strip() and _keeps(original, candidate) else fallback


NAMES = {"hi": "Hindi", "bn": "Bengali", "gu": "Gujarati", "kn": "Kannada", "ml": "Malayalam", "mr": "Marathi",
         "pa": "Punjabi (Gurmukhi)", "ta": "Tamil", "te": "Telugu", "ur": "Urdu"}


def nova_translate(bedrock, model_id, items, lang):
    """Natural UI translation with Nova; returns {key: text}. Missing/invalid keys are handled by choose()."""
    import sys
    sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[1] / "src"))
    from common.llm import parse_json_loose

    prompt = (
        f"Translate these app UI strings from English to {NAMES[lang]} for a warm Indian family cooking app. "
        "Keep EXACTLY unchanged (same spelling, Latin script): Andaaz Se, Annapurna, Nani, Dadi, and every {placeholder} in braces. "
        "Use natural word order and normal spacing around them. Everything else must be in the native script of "
        f"{NAMES[lang]} (never English words written in Latin letters, never Hinglish). "
        "'{n} of {total}' means a count such as '2 of 6'. Reply with ONLY a JSON object with the same keys.\n"
        + json.dumps(items, ensure_ascii=False)
    )
    r = bedrock.converse(modelId=model_id, messages=[{"role": "user", "content": [{"text": prompt}]}], inferenceConfig={"maxTokens": 4000, "temperature": 0.2})
    return parse_json_loose("".join(c.get("text", "") for c in r["output"]["message"]["content"])) or {}


def translate_strings(strings, lang, translate_fn, translate_html_fn, natural_fn=None):
    keys = list(strings)
    plain_keys = [k for k in keys if not _PATTERN.search(strings[k])]
    out = dict(zip(plain_keys, translate_fn([strings[k] for k in plain_keys], lang)))
    protected = {k: strings[k] for k in keys if k not in out}
    natural = natural_fn(protected, lang) if natural_fn and protected else {}
    for k, v in protected.items():
        cand = natural.get(k)
        out[k] = cand if choose(v, cand, None) else restore(translate_html_fn(protect(v), lang))
    return {k: out[k] for k in keys}


def main():
    root = pathlib.Path(__file__).resolve().parents[2]
    sys.path.insert(0, str(root / "backend/src"))
    import boto3

    from api.translate import aws_translate_fn

    client = boto3.client("translate", region_name="ap-south-1")
    plain = aws_translate_fn(client)

    def as_html(doc, lang):
        r = client.translate_document(
            Document={"Content": doc.encode("utf8"), "ContentType": "text/html"}, SourceLanguageCode="en", TargetLanguageCode=lang
        )
        return r["TranslatedDocument"]["Content"].decode("utf8")

    natural_fn = None
    llm_profile = os.environ.get("LLM_PROFILE")  # e.g. "team": the account where Bedrock Nova is enabled
    if llm_profile:
        bedrock = boto3.Session(profile_name=llm_profile, region_name="ap-south-1").client("bedrock-runtime")
        natural_fn = lambda items, lang: nova_translate(bedrock, os.environ.get("LLM_MODEL_ID", "global.amazon.nova-2-lite-v1:0"), items, lang)

    folder = root / "frontend/src/i18n/strings"
    en = json.loads((folder / "en.json").read_text(encoding="utf8"))
    args = sys.argv[1:]
    changed_only = "--changed" in args
    langs = [a for a in args if not a.startswith("--")] or LANGS
    if changed_only:
        # Only keys that are new or whose English changed since the last commit; the rest (and hand fixes) stay.
        import subprocess
        old_en = json.loads(subprocess.run(["git", "show", "HEAD:frontend/src/i18n/strings/en.json"], cwd=root,
                                           capture_output=True, text=True, encoding="utf8", check=True).stdout)
        todo = {k: v for k, v in en.items() if old_en.get(k) != v}
        print("changed keys:", len(todo))
    for lang in langs:
        if changed_only:
            current = json.loads((folder / f"{lang}.json").read_text(encoding="utf8"))
            fresh = translate_strings(todo, lang, plain, as_html, natural_fn) if todo else {}
            out = {k: fresh.get(k, current.get(k, en[k])) for k in en}
        else:
            out = translate_strings(en, lang, plain, as_html, natural_fn)
        (folder / f"{lang}.json").write_text(json.dumps(out, ensure_ascii=False, indent=2) + "\n", encoding="utf8")
        print("wrote", lang, len(out))


if __name__ == "__main__":
    main()
