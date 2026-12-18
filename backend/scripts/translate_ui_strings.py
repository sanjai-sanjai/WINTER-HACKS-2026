"""Translate frontend/src/i18n/strings/en.json into every UI language with Amazon Translate.

Run (needs AWS credentials):  backend/.venv/Scripts/python backend/scripts/translate_ui_strings.py
Brand words and {placeholders} are protected so they come back unchanged.
"""
import json
import pathlib
import re
import sys

KEEP = ["Andaaz Se", "Annapurna", "Nani", "Dadi"]
LANGS = ["hi", "bn", "gu", "kn", "ml", "mr", "pa", "ta", "te", "ur"]
_PATTERN = re.compile(r"\{[a-zA-Z]+\}|" + "|".join(re.escape(w) for w in KEEP))


def protect(text):
    keep = []

    def sub(m):
        keep.append(m.group(0))
        return f"QX{len(keep) - 1}Z"

    return _PATTERN.sub(sub, text), keep


def restore(text, keep):
    return re.sub(r"QX(\d+)Z", lambda m: keep[int(m.group(1))], text, flags=re.I)


def translate_strings(strings, lang, translate_fn):
    keys = list(strings)
    masked = [protect(strings[k]) for k in keys]
    out = translate_fn([m for m, _ in masked], lang)
    return {k: restore(t, keep) for k, t, (_, keep) in zip(keys, out, masked)}


def main():
    root = pathlib.Path(__file__).resolve().parents[2]
    sys.path.insert(0, str(root / "backend/src"))
    import boto3

    from api.translate import aws_translate_fn

    fn = aws_translate_fn(boto3.client("translate", region_name="ap-south-1"))
    folder = root / "frontend/src/i18n/strings"
    en = json.loads((folder / "en.json").read_text(encoding="utf8"))
    for lang in sys.argv[1:] or LANGS:
        out = translate_strings(en, lang, fn)
        (folder / f"{lang}.json").write_text(json.dumps(out, ensure_ascii=False, indent=2) + "\n", encoding="utf8")
        print("wrote", lang, len(out))


if __name__ == "__main__":
    main()
