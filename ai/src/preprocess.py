from __future__ import annotations

import re

ALIASES = {
    "brp": "berapa",
    "hrg": "harga",
    "rp": "rupiah",
    "gr": "gram",
    "kg": "kg",
    "ltr": "liter",
    "l": "liter",
    "pcs": "pcs",
    "pc": "pcs",
    "biji": "pcs",
    "buah": "pcs",
}


def normalize_text(text: str) -> str:
    t = str(text).lower()
    t = t.replace("/", " ").replace("-", " ")
    t = re.sub(r"rp\s*([0-9][0-9\.,]*)", r"rupiah \1", t)
    t = re.sub(r"[^a-z0-9\s]", " ", t)
    tokens = [ALIASES.get(tok, tok) for tok in t.split()]
    t = " ".join(tokens)
    t = re.sub(r"\s+", " ", t).strip()
    return t


class PreprocessTransformer:
    """Pickle-stable transformer used in sklearn pipelines."""

    def fit(self, X, y=None):
        return self

    def transform(self, X):
        return [normalize_text(x) for x in X]
