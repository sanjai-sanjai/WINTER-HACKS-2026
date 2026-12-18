"""Recipe translation with Amazon Translate. Nani's own words (originalWords, questionHi) are never translated."""
import copy

from common import deps

DELIM = "\n¶\n"
MAX_BYTES = 9000  # Translate's limit is 10,000 bytes per call


def _fields(r):
    """(getter-path, ...) pairs of every translatable string, in a stable order."""
    paths = [("dishName",), ("description",)]
    for i, _ in enumerate(r.get("ingredients", [])):
        paths += [("ingredients", i, "name"), ("ingredients", i, "quantity")]
    for i, _ in enumerate(r.get("steps", [])):
        paths += [("steps", i, "instruction"), ("steps", i, "visualCue")]
    for i, _ in enumerate(r.get("openQuestions", [])):
        paths += [("openQuestions", i, "questionEn")]
    return paths


def _get(obj, p):
    for k in p:
        obj = obj[k]
    return obj


def _set(obj, p, value):
    for k in p[:-1]:
        obj = obj[k]
    obj[p[-1]] = value


def translate_recipe(recipe, lang, translate_fn):
    out = copy.deepcopy(recipe)
    paths = _fields(out)
    texts = [str(_get(out, p) or "") for p in paths]
    for p, t in zip(paths, translate_fn(texts, lang)):
        _set(out, p, t)
    return out


def aws_translate_fn(client):
    def one(text, lang):
        if not text.strip():
            return text
        return client.translate_text(Text=text, SourceLanguageCode="en", TargetLanguageCode=lang)["TranslatedText"]

    def run(texts, lang):
        out, batch = [], []

        def flush():
            if not batch:
                return
            joined = one(DELIM.join(batch), lang)
            parts = joined.split(DELIM.strip())
            parts = [p.strip("\n") for p in parts]
            if len(parts) != len(batch):  # Translate mangled the delimiter: go one by one
                parts = [one(t, lang) for t in batch]
            out.extend(p if b.strip() else b for p, b in zip(parts, batch))
            batch.clear()

        for t in texts:
            if sum(len(x.encode()) + len(DELIM.encode()) for x in batch) + len(t.encode()) > MAX_BYTES:
                flush()
            batch.append(t)
        flush()
        return out

    return run


def default_translate_fn():
    return aws_translate_fn(deps.translate())


def translated_item(item, lang):
    """Returns (item, lang actually served). Cached per recipe version; falls back to English on failure."""
    store = deps.store()
    version = int(item.get("version") or 0)
    cached = store.get_translation(item["id"], lang)
    if cached and int(cached.get("version", -1)) == version:
        return {**item, **cached["data"]}, lang
    try:
        t = translate_recipe(item, lang, default_translate_fn())
    except Exception:
        return item, "en"
    data = {k: t[k] for k in ("dishName", "description", "ingredients", "steps", "openQuestions")}
    store.put_translation(item["id"], lang, version, data)
    return {**item, **data}, lang
