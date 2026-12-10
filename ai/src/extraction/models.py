"""Dua tagger yang dibandingkan + klasifikasi jenis transaksi."""
from __future__ import annotations

import sklearn_crfsuite
from sklearn.feature_extraction import DictVectorizer
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.pipeline import FeatureUnion, Pipeline

from ..config import RANDOM_SEED
from .features import sent_features

MODEL_VERSION = "fiku-extract-v0.2.0"


class CRFTagger:
    """Conditional Random Field: memprediksi seluruh urutan label sekaligus."""

    kind = "crf"

    def __init__(self, c1: float = 0.1, c2: float = 0.1):
        self.params = {"c1": c1, "c2": c2}
        self.model = sklearn_crfsuite.CRF(
            algorithm="lbfgs", c1=c1, c2=c2, max_iterations=200, all_possible_transitions=True
        )

    def fit(self, sents: list[list[str]], tags: list[list[str]]):
        self.model.fit([sent_features(s) for s in sents], tags)
        return self

    def predict(self, sents: list[list[str]]) -> list[list[str]]:
        return [list(t) for t in self.model.predict([sent_features(s) for s in sents])]


class TokenLogRegTagger:
    """Logistic Regression per token: tiap token diklasifikasi terpisah (tanpa transisi label)."""

    kind = "token_logreg"

    def __init__(self, C: float = 1.0):
        self.params = {"C": C}
        self.model = Pipeline([
            ("vec", DictVectorizer()),
            ("clf", LogisticRegression(C=C, max_iter=3000, random_state=RANDOM_SEED)),
        ])

    def fit(self, sents: list[list[str]], tags: list[list[str]]):
        X = [f for s in sents for f in sent_features(s)]
        y = [t for ts in tags for t in ts]
        self.model.fit(X, y)
        return self

    def predict(self, sents: list[list[str]]) -> list[list[str]]:
        out = []
        for s in sents:
            out.append(list(self.model.predict(sent_features(s))) if s else [])
        return out


def build_tx_classifier(C: float = 5.0) -> Pipeline:
    """Jenis transaksi (pembelian/penjualan/pengeluaran) dari teks utuh."""
    return Pipeline([
        ("feats", FeatureUnion([
            ("word", TfidfVectorizer(ngram_range=(1, 2), sublinear_tf=True)),
            ("char", TfidfVectorizer(analyzer="char_wb", ngram_range=(2, 4), sublinear_tf=True)),
        ])),
        ("clf", LogisticRegression(C=C, max_iter=3000, random_state=RANDOM_SEED)),
    ])
