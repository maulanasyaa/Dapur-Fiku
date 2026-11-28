from __future__ import annotations

import re
from difflib import SequenceMatcher

from .data_loader import FikuData
from .preprocess import normalize_text

STOPWORDS = {
    "berapa", "hpp", "harga", "pokok", "modal", "resep", "bahan", "jual", "catat",
    "penjualan", "pembelian", "untuk", "dong", "ya", "tolong", "cek", "lihat",
    "detail", "apa", "saja", "aja", "itu", "ini", "saya", "aku", "mau", "pak",
    "bu", "kak", "mbak", "mas", "bang", "pesan", "order", "minta", "kirim",
    "ambil", "bikin", "buat", "tolong", "catetin", "catatkan", "hari", "ini",
    "kemarin", "berapa", "total", "riwayat", "transaksi", "laporan", "pcs",
    "cup", "jar", "box", "bungkus", "porsi",
}

# Manual aliases for partial/common mentions -> menu_name keywords
ALIASES = {
    "nastar": "nastar malay",
    "klapper": "klappertart",
    "klappertart": "klappertart",
    "soft cookie": "soft cookies",
    "cookies": "soft cookies",
    "cookie": "soft cookies",
    "milk bun": "milk bun",
    "bolu kukus": "bolu kukus tanpa soda",
    "dimsum": "dimsum ayam udang",
    "serabi": "serabi kinca durian",
    "soes": "soes isi chantily",
    "sus": "soes isi chantily",
    "bluder": "bluder original",
    "karipap": "karipap",
    "telang": "telang sereh lemon",
    "cold press": "cold press juice",
    "juice": "cold press juice",
    "jus": "cold press juice",
    "cake tape": "cake tape keju cup",
}


def _norm_name(s: str) -> str:
    s = normalize_text(s)
    s = re.sub(r"\b\d+\b", " ", s)
    toks = [t for t in s.split() if t not in STOPWORDS and len(t) > 1]
    return re.sub(r"\s+", " ", " ".join(toks)).strip()


def _apply_alias(q: str) -> str:
    q2 = f" {q} "
    for alias, target in sorted(ALIASES.items(), key=lambda x: -len(x[0])):
        if f" {alias} " in q2 or q.startswith(alias) or q.endswith(alias) or alias in q:
            # only apply when alias appears as token-ish
            if re.search(rf"\b{re.escape(alias)}\b", q):
                q2 = q2.replace(alias, target)
    return re.sub(r"\s+", " ", q2).strip()


def resolve_menu(text: str, data: FikuData, threshold: float = 0.45):
    raw = normalize_text(text)
    q = _apply_alias(_norm_name(raw))
    if not q:
        # try alias on raw normalized
        q = _apply_alias(normalize_text(raw))
    if not q:
        return None

    q_tokens = set(q.split())
    best = None
    best_score = 0.0
    for _, row in data.menu.iterrows():
        name = normalize_text(str(row["menu_name"]))
        name_tokens = set(name.split())
        # exact/substring
        score = SequenceMatcher(None, q, name).ratio()
        if name in q or q in name:
            score = max(score, 0.97)
        # token overlap
        if q_tokens and name_tokens:
            overlap = len(q_tokens & name_tokens) / max(1, len(name_tokens))
            precision = len(q_tokens & name_tokens) / max(1, len(q_tokens))
            score = max(score, 0.55 * overlap + 0.25 * precision + 0.2 * score)
        # all menu tokens present
        if name_tokens and name_tokens.issubset(q_tokens):
            score = max(score, 0.99)
        # partial key token match via alias normalization already done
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
