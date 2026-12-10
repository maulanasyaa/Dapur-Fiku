"""Runtime ekstraksi: teks (hasil STT/ketikan) -> draf transaksi JSON."""
from __future__ import annotations

from pathlib import Path

import joblib

from ..config import ARTIFACTS
from .models import MODEL_VERSION
from .parse import spans_to_fields, spans_to_items, tokenize

MODEL_PATH = ARTIFACTS / "extraction_model.joblib"
DRAFT_FIELDS = ("transaction_type", "item_name", "quantity", "unit", "price_idr")

# Kata yang sering salah ditandai tagger sebagai nama barang (fragmen harga).
STOP_ITEM_WORDS = {
    "per", "kilonya", "liternya", "itu", "dan", "sama",
    "yang", "dengan", "saja", "juga", "nya", "untuk", "adalah",
}

# Kata pemicu jenis transaksi per barang.
TYPE_TRIGGERS = [
    ("beli", "pembelian"),
    ("jual", "penjualan"),
    ("jualan", "penjualan"),
    ("bayar", "pengeluaran"),
    ("bayarkan", "pengeluaran"),
]


def infer_per_item_types(text_norm: str, items: list[dict]) -> None:
    """Isi `transaction_type` tiap item dari kata pemicu terdekat sebelumnya.

    Model hanya mengklasifikasikan jenis untuk SATU kalimat. Untuk ucapan
    campuran (mis. "beli X … jual Y"), tipe tiap barang ditentukan dari
    pemicu terakhir yang muncul sebelum nama barang di teks ternormalisasi.
    """
    for it in items:
        name = (it.get("item_name") or "").strip().lower()
        if not name:
            continue
        pos = text_norm.find(name)
        if pos < 0:
            continue
        prefix = text_norm[:pos]
        best = None
        for word, ttype in TYPE_TRIGGERS:
            idx = prefix.rfind(word)
            if idx >= 0 and (best is None or idx > best[0]):
                best = (idx, ttype)
        if best:
            it["transaction_type"] = best[1]


def _is_fragment_item(item: dict) -> bool:
    name = (item.get("item_name") or "").strip().lower()
    if not name:
        return False
    return all(w in STOP_ITEM_WORDS for w in name.split())


def _is_per_unit_fragment(item: dict) -> bool:
    """Fragmen yang menyebut harga per satuan, mis. "per kilonya Rp50.000"."""
    name = (item.get("item_name") or "").strip().lower()
    words = name.split()
    return "per" in words or any(w.endswith("nya") for w in words)


def merge_price_fragments(items: list[dict]) -> list[dict]:
    """Gabungkan fragmen harga (mis. "per kilonya Rp50.000") ke barang sebelumnya.

    Model sering menandai keterangan harga sebagai item terpisah. Jika sebuah
    fragmen hanya membawa price dan ada barang valid sebelumnya yang belum punya
    price, harga tersebut dipindahkan ke barang itu dan fragmen dibuang.

    Fragmen bernuansa "per …nya" adalah harga SATUAN; karena kontrak API memakai
    total, nilai tersebut dikalikan quantity barang target agar tetap konsisten
    (FE membagi total dengan quantity untuk mendapatkan harga satuan).
    """
    out: list[dict] = []
    for it in items:
        if _is_fragment_item(it) and it.get("price_idr") is not None:
            for j in range(len(out) - 1, -1, -1):
                target = out[j]
                if not _is_fragment_item(target) and target.get("price_idr") is None:
                    price = it["price_idr"]
                    if _is_per_unit_fragment(it) and target.get("quantity"):
                        price = int(round(price * target["quantity"]))
                    target["price_idr"] = price
                    break
            continue
        out.append(it)
    # Buang item yang benar-benar kosong (tanpa entitas).
    return [
        it for it in out
        if any(v is not None for v in it.values())
    ]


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
        items = merge_price_fragments(spans_to_items(tokens, tags))
        has_entity = any(v is not None for it in items for v in it.values())
        tx_type = str(self.tx_clf.predict([" ".join(tokens)])[0]) if has_entity else None
        confidence = None
        if tx_type is not None:
            confidence = round(float(self.tx_clf.predict_proba([" ".join(tokens)])[0].max()), 4)

        text_norm = " ".join(tokens)
        infer_per_item_types(text_norm, items)

        def missing(it: dict) -> list[str]:
            it_type = it.get("transaction_type") or tx_type
            return [f for f in DRAFT_FIELDS if {**it, "transaction_type": it_type}.get(f) is None]

        # Field level atas = barang pertama, agar klien lama tetap jalan.
        # `items` berisi semua barang yang disebut dalam satu kalimat.
        if not items:
            items = [{}]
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
