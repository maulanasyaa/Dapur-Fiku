"""Metrik level field: precision, recall, F1 per field + exact match per kalimat.

- TP: field diprediksi dan nilainya sama dengan gold.
- FP: field diprediksi tapi nilainya salah, atau gold-nya memang kosong (mengarang).
- FN: gold ada tapi prediksi kosong atau salah.
- Exact match: kelima field (termasuk yang seharusnya kosong) benar semua.
"""
from __future__ import annotations

FIELDS = ("transaction_type", "item_name", "quantity", "unit", "price_idr")


def _eq(a, b) -> bool:
    if a is None or b is None:
        return a is None and b is None
    if isinstance(a, (int, float)) and isinstance(b, (int, float)):
        return abs(float(a) - float(b)) < 1e-6
    return a == b


def _prf(tp: int, fp: int, fn: int) -> dict:
    p = tp / (tp + fp) if tp + fp else 0.0
    r = tp / (tp + fn) if tp + fn else 0.0
    f1 = 2 * p * r / (p + r) if p + r else 0.0
    return {"precision": round(p, 4), "recall": round(r, 4), "f1": round(f1, 4)}


def field_metrics(golds: list[dict], preds: list[dict]) -> dict:
    per_field = {}
    tot_tp = tot_fp = tot_fn = 0
    for f in FIELDS:
        tp = fp = fn = 0
        for g, p in zip(golds, preds):
            gv, pv = g.get(f), p.get(f)
            ok = _eq(gv, pv)
            if pv is not None:
                tp += ok
                fp += not ok
            if gv is not None and not ok:
                fn += 1
        per_field[f] = {**_prf(tp, fp, fn), "support": sum(g.get(f) is not None for g in golds)}
        tot_tp, tot_fp, tot_fn = tot_tp + tp, tot_fp + fp, tot_fn + fn

    exact = sum(all(_eq(g.get(f), p.get(f)) for f in FIELDS) for g, p in zip(golds, preds))
    return {
        "micro": _prf(tot_tp, tot_fp, tot_fn),
        "exact_match": round(exact / len(golds), 4) if golds else 0.0,
        "per_field": per_field,
        "n": len(golds),
    }
