"""Fitur per token untuk sequence labeling (dipakai CRF dan LogReg).

Fitur sengaja tidak memakai daftar nama barang/menu, supaya model belajar
dari konteks kalimat dan tetap bisa mengenali barang baru.
"""
from __future__ import annotations

from .parse import CURRENCY, MULTIPLIERS, NUMBER_WORDS, UNIT_CANON, number_token

PRICE_CUES = {
    "harga", "total", "totalnya", "bayar", "seharga", "sebesar", "habis",
    "dapat", "senilai", "biaya", "dibayar",
}
TX_CUES = {"beli", "belanja", "jual", "terjual", "pesan", "order", "laku", "bayar", "pengeluaran", "pembelian", "penjualan"}
FUNCTION_WORDS = {"di", "dari", "ke", "buat", "untuk", "sama", "yang", "dengan", "lagi", "dulu", "sudah", "udah", "tadi", "ya"}


def _token_flags(w: str) -> dict:
    num = number_token(w)
    return {
        "is_num": num is not None,
        "is_big_num": num is not None and num >= 1000,
        "is_numword": w in NUMBER_WORDS,
        "is_mult": w in MULTIPLIERS,
        "is_cur": w in CURRENCY,
        "is_unit": w in UNIT_CANON,
        "is_price_cue": w in PRICE_CUES,
        "is_tx_cue": w in TX_CUES,
        "is_func": w in FUNCTION_WORDS,
    }


def token_features(tokens: list[str], i: int) -> dict:
    w = tokens[i]
    f = {"bias": 1.0, "w": w, "suf3": w[-3:], "pre3": w[:3], "len": str(min(len(w), 8))}
    f.update(_token_flags(w))
    for off in (-2, -1, 1, 2):
        j = i + off
        if 0 <= j < len(tokens):
            f[f"{off}:w"] = tokens[j]
            f.update({f"{off}:{k}": v for k, v in _token_flags(tokens[j]).items()})
        else:
            f[f"{off}:pad"] = True
    return f


def sent_features(tokens: list[str]) -> list[dict]:
    return [token_features(tokens, i) for i in range(len(tokens))]
