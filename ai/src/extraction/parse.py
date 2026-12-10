"""Tokenisasi dan konversi span hasil model menjadi nilai terstruktur.

Model hanya menandai *posisi* entitas di kalimat (label BIO). Modul ini
mengubah span tersebut menjadi nilai: "31 ribu" -> 31000, "kilo" -> "kg".
Field yang tidak ada span-nya tetap None; tidak ada nilai default/tebakan.
"""
from __future__ import annotations

import re

TOKEN_RE = re.compile(r"\d+(?:[.,]\d+)*|[a-z]+")

LABELS = ("ITEM", "QTY", "UNIT", "PRICE")

UNIT_CANON = {
    "kg": "kg", "kilo": "kg", "kilogram": "kg",
    "gram": "gram", "gr": "gram", "g": "gram",
    "ons": "ons",
    "liter": "liter", "ltr": "liter", "l": "liter",
    "ml": "ml",
    "butir": "butir",
    "pack": "pack", "pak": "pack", "bungkus": "pack",
    "botol": "botol",
    "tray": "tray", "rak": "tray",
    "pcs": "pcs", "biji": "pcs", "buah": "pcs",
    "jar": "jar", "toples": "jar",
    "porsi": "porsi",
    "cup": "cup", "gelas": "cup",
    "box": "box", "dus": "box",
    "lembar": "lembar",
}

NUM_WORDS = {
    "nol": 0, "satu": 1, "dua": 2, "tiga": 3, "empat": 4, "lima": 5,
    "enam": 6, "tujuh": 7, "delapan": 8, "sembilan": 9,
}
SPECIAL_WORDS = {"sepuluh": 10, "sebelas": 11, "seratus": 100}
SE_MULTIPLIERS = {"seribu": 1_000, "sejuta": 1_000_000}
MULTIPLIERS = {"ribu": 1_000, "rb": 1_000, "k": 1_000, "juta": 1_000_000, "jt": 1_000_000}
FRACTIONS = {"setengah": 0.5}
CURRENCY = {"rp", "rupiah"}
NUMBER_WORDS = (
    set(NUM_WORDS) | set(SPECIAL_WORDS) | set(SE_MULTIPLIERS) | set(MULTIPLIERS)
    | set(FRACTIONS) | {"belas", "puluh", "ratus"}
)


def tokenize(text: str) -> list[str]:
    return TOKEN_RE.findall(str(text).lower())


def number_token(tok: str) -> float | None:
    """Angka berbentuk digit. Titik/koma per 3 digit = pemisah ribuan."""
    if re.fullmatch(r"\d{1,3}(?:\.\d{3})+", tok) or re.fullmatch(r"\d{1,3}(?:,\d{3})+", tok):
        return float(re.sub(r"[.,]", "", tok))
    if re.fullmatch(r"\d+", tok):
        return float(tok)
    if re.fullmatch(r"\d+[.,]\d+", tok):
        return float(tok.replace(",", "."))
    return None


def parse_number(tokens: list[str]) -> float | None:
    """Gabungan digit dan kata bilangan Indonesia: "dua puluh lima ribu" -> 25000."""
    total = group = digit = 0.0
    seen = False
    for t in tokens:
        v = number_token(t)
        if v is not None:
            digit += v
        elif t in NUM_WORDS:
            digit += NUM_WORDS[t]
        elif t in SPECIAL_WORDS:
            group += SPECIAL_WORDS[t]
        elif t == "belas":
            group += digit + 10
            digit = 0
        elif t == "puluh":
            group += digit * 10
            digit = 0
        elif t == "ratus":
            group += digit * 100
            digit = 0
        elif t in FRACTIONS:
            digit += FRACTIONS[t]
        elif t in SE_MULTIPLIERS:
            total += SE_MULTIPLIERS[t]
        elif t in MULTIPLIERS:
            base = group + digit
            total += (base or 1) * MULTIPLIERS[t]
            group = digit = 0
        else:
            continue
        seen = True
    return total + group + digit if seen else None


def clean_number(x: float | None) -> int | float | None:
    if x is None:
        return None
    return int(x) if float(x).is_integer() else round(float(x), 3)


def normalize_unit(tokens: list[str]) -> str | None:
    if not tokens:
        return None
    for t in tokens:
        if t in UNIT_CANON:
            return UNIT_CANON[t]
    return " ".join(tokens)


def extract_spans(tokens: list[str], tags: list[str]) -> dict[str, list[list[str]]]:
    """BIO -> {label: [span_tokens, ...]}. I-X tanpa B-X tetap dianggap awal span."""
    spans: dict[str, list[list[str]]] = {}
    label: str | None = None
    cur: list[str] = []

    def flush():
        if label and cur:
            spans.setdefault(label, []).append(cur)

    for tok, tag in zip(tokens, tags):
        if tag == "O":
            flush()
            label, cur = None, []
            continue
        prefix, lab = tag.split("-", 1)
        if prefix == "B" or lab != label:
            flush()
            label, cur = lab, [tok]
        else:
            cur.append(tok)
    flush()
    return spans


def _span_sequence(tokens: list[str], tags: list[str]) -> list[tuple[str, list[str]]]:
    """BIO -> [(label, span_tokens), ...] berurutan sesuai posisi di kalimat."""
    seq: list[tuple[str, list[str]]] = []
    label: str | None = None
    for tok, tag in zip(tokens, tags):
        if tag == "O":
            label = None
            continue
        prefix, lab = tag.split("-", 1)
        if prefix == "B" or lab != label:
            seq.append((lab, [tok]))
            label = lab
        else:
            seq[-1][1].append(tok)
    return seq


def _group_to_fields(group: dict[str, list[str]]) -> dict:
    item, qty, unit, price = (group.get(k) for k in LABELS)
    price_val = parse_number(price) if price else None
    return {
        "item_name": " ".join(item) if item else None,
        "quantity": clean_number(parse_number(qty)) if qty else None,
        "unit": normalize_unit(unit) if unit else None,
        "price_idr": int(round(price_val)) if price_val else None,
    }


def spans_to_items(tokens: list[str], tags: list[str]) -> list[dict]:
    """Pecah kalimat menjadi beberapa barang ("nastar 2 jar sama bluder 3 pcs").

    Span dibaca berurutan; barang baru dimulai saat label yang sama muncul lagi
    (mis. ITEM kedua, atau QTY kedua pada pola "2 kg gula dan 1 kg telur").
    Selalu mengembalikan minimal satu barang (bisa kosong semua).
    """
    groups: list[dict[str, list[str]]] = [{}]
    for lab, span in _span_sequence(tokens, tags):
        if lab in groups[-1]:
            groups.append({})
        groups[-1][lab] = span
    return [_group_to_fields(g) for g in groups]


def spans_to_fields(tokens: list[str], tags: list[str]) -> dict:
    """Barang pertama di kalimat (kompatibel dengan format satu transaksi)."""
    return spans_to_items(tokens, tags)[0]
