"""Runtime ekstraksi: teks (hasil STT/ketikan) -> draf transaksi JSON."""
from __future__ import annotations

from pathlib import Path

import joblib

from ..config import ARTIFACTS
from .models import MODEL_VERSION
from .parse import spans_to_fields, spans_to_items, tokenize

MODEL_PATH = ARTIFACTS / "extraction_model.joblib"
DRAFT_FIELDS = ("transaction_type", "item_name", "quantity", "unit", "price_idr")


class TransactionExtractor:
    def __init__(self, tagger, tx_clf, version: str = MODEL_VERSION):
        self.tagger = tagger
        self.tx_clf = tx_clf
        self.version = version

    @property
    def model_name(self) -> str:
        return self.tagger.kind

    def save(self, path: Path = MODEL_PATH) -> None:
        joblib.dump(self, path)

    @staticmethod
    def load(path: Path = MODEL_PATH) -> "TransactionExtractor":
        return joblib.load(path)

    def predict_fields(self, sents: list[list[str]]) -> list[dict]:
        tags = self.tagger.predict(sents)
        tx = self.tx_clf.predict([" ".join(s) for s in sents])
        out = []
        for s, tg, t in zip(sents, tags, tx):
            fields = spans_to_fields(s, tg)
            # Tanpa satu pun entitas, kalimat dianggap bukan transaksi: jenis tidak ditebak.
            has_entity = any(v is not None for v in fields.values())
            out.append({"transaction_type": str(t) if has_entity else None, **fields})
        return out

    def extract(self, text: str) -> dict:
        tokens = tokenize(text)
        tags = self.tagger.predict([tokens])[0]
        items = spans_to_items(tokens, tags)
        has_entity = any(v is not None for it in items for v in it.values())
        tx_type = str(self.tx_clf.predict([" ".join(tokens)])[0]) if has_entity else None
        confidence = None
        if tx_type is not None:
            confidence = round(float(self.tx_clf.predict_proba([" ".join(tokens)])[0].max()), 4)

        def missing(it: dict) -> list[str]:
            return [f for f in DRAFT_FIELDS if {**it, "transaction_type": tx_type}.get(f) is None]

        # Field level atas = barang pertama, agar klien lama tetap jalan.
        # `items` berisi semua barang yang disebut dalam satu kalimat.
        return {
            "text": text,
            "normalized_text": " ".join(tokens),
            "transaction_type": tx_type,
            **items[0],
            "items": [{**it, "missing_fields": missing(it)} for it in items],
            "type_confidence": confidence,
            "missing_fields": missing(items[0]),
            "model_name": self.model_name,
            "model_version": self.version,
            "data_origin": "extracted_from_user_text",
        }
