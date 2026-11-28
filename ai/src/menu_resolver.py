from __future__ import annotations

import re
from difflib import SequenceMatcher

from .data_loader import FikuData
from .preprocess import normalize_text


def _norm_name(s: str) -> str:
    s = normalize_text(s)
    s = re.sub(r"\b(berapa|hpp|harga|pokok|modal|resep|bahan|jual|catat|penjualan|pembelian|untuk|dong|ya|tolong|cek|lihat|detail|apa|saja|aja|itu)\b", " ", s)
    return re.sub(r"\s+", " ", s).strip()


def resolve_menu(text: str, data: FikuData, threshold: float = 0.45):
    q = _norm_name(text)
    if not q:
        return None
    best = None
    best_score = 0.0
    for _, row in data.menu.iterrows():
        name = normalize_text(str(row["menu_name"]))
        score = SequenceMatcher(None, q, name).ratio()
        # token overlap bonus
        qtok = set(q.split())
        ntok = set(name.split())
        if qtok and ntok:
            overlap = len(qtok & ntok) / max(1, len(ntok))
            score = max(score, 0.6 * score + 0.4 * overlap)
        if name in q or q in name:
            score = max(score, 0.95)
        if score > best_score:
            best_score = score
            best = row
    if best is None or best_score < threshold:
        return None
    return {
        "menu_id": str(best["menu_id"]),
        "menu_name": str(best["menu_name"]),
        "score": round(float(best_score), 4),
        "sales_unit": str(best.get("sales_unit", "")),
        "catalog_selling_price_idr": float(best.get("catalog_selling_price_idr", 0) or 0),
    }
