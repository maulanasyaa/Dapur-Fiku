"""Latih, bandingkan, dan simpan model ekstraksi transaksi.

Jalankan dari folder ai/:  python -m src.extraction.train

Alur:
1. Bangun dataset berlabel (split train/val/test per record transaksi).
2. Tuning hyperparameter tiap model di data validasi.
3. Pilih model terbaik berdasarkan exact match validasi (bukan test).
4. Latih ulang di train+val, laporkan metrik di test, simpan artefak & laporan.
"""
from __future__ import annotations

import json
from datetime import datetime, timezone

from ..config import ARTIFACTS, DATA_DIR, REPORTS
from ..data_loader import load_fiku_data
from ..menu_resolver import resolve_menu
from ..serving.predictor import IntentPredictor, _extract_qty_unit, _parse_price
from .dataset import TEMPLATES, build_dataset
from .evaluate import FIELDS, field_metrics
from .extractor import MODEL_PATH, TransactionExtractor
from .models import MODEL_VERSION, CRFTagger, TokenLogRegTagger, build_tx_classifier
from .parse import UNIT_CANON, tokenize

CANDIDATES = {
    "crf": [(f"c1={c1},c2={c2}", lambda c1=c1, c2=c2: CRFTagger(c1, c2))
            for c1 in (0.0, 0.05, 0.2) for c2 in (0.01, 0.1, 0.5)],
    "token_logreg": [(f"C={C}", lambda C=C: TokenLogRegTagger(C)) for C in (0.3, 1.0, 3.0, 10.0)],
}
TEST_ONLY_TEMPLATES = {tid for tpls in TEMPLATES.values() for tid, _, role in tpls if role == "test"}
VAL_ONLY_TEMPLATES = {tid for tpls in TEMPLATES.values() for tid, _, role in tpls if role == "val"}


def _score(m: dict) -> tuple:
    return (m["exact_match"], m["micro"]["f1"])


def fit_extractor(make_tagger, rows: list[dict]) -> TransactionExtractor:
    sents = [r["tokens"] for r in rows]
    tagger = make_tagger().fit(sents, [r["tags"] for r in rows])
    tx_clf = build_tx_classifier().fit([" ".join(s) for s in sents], [r["gold"]["transaction_type"] for r in rows])
    return TransactionExtractor(tagger, tx_clf)


def score_preds(rows: list[dict], preds: list[dict]) -> dict:
    """Metrik field + exact match khusus kalimat dari template yang hanya ada di test."""
    m = field_metrics([r["gold"] for r in rows], preds)
    unseen = [(r, p) for r, p in zip(rows, preds) if r["template_id"] in TEST_ONLY_TEMPLATES]
    if unseen:
        m["unseen_exact_match"] = field_metrics([r["gold"] for r, _ in unseen], [p for _, p in unseen])["exact_match"]
        m["unseen_n"] = len(unseen)
    return m


def evaluate(ext: TransactionExtractor, rows: list[dict]) -> tuple[dict, list[dict]]:
    preds = ext.predict_fields([r["tokens"] for r in rows])
    return score_preds(rows, preds), preds


def baseline_predict(rows: list[dict]) -> list[dict]:
    """Pendekatan aturan/regex yang sudah ada di serving/predictor.py (pembanding)."""
    data = load_fiku_data()
    tx_map = {"catat_pembelian": "pembelian", "catat_penjualan": "penjualan"}
    out = []
    for r in rows:
        text = r["text"]
        qty, unit = _extract_qty_unit(text)
        menu = resolve_menu(text, data)
        out.append({
            "transaction_type": tx_map.get(IntentPredictor._rule_intent(None, text)),
            "item_name": " ".join(tokenize(menu["menu_name"])) if menu else None,
            "quantity": qty,
            "unit": UNIT_CANON.get(unit, unit) if unit else None,
            "price_idr": _parse_price(text),
        })
    return out


def _row(name: str, m: dict) -> str:
    mi = m["micro"]
    return (f"| {name} | {mi['precision']:.4f} | {mi['recall']:.4f} | {mi['f1']:.4f} | "
            f"{m['exact_match']:.4f} | {m['unseen_exact_match']:.4f} |")


def write_report(summary: dict, errors: list[dict]) -> None:
    best = summary["best_model"]
    test = summary["test"]
    lines = [
        "# Perbandingan Model Ekstraksi Transaksi",
        "",
        f"Generated: {summary['generated_at']}  ",
        f"Model version: `{summary['model_version']}`",
        "",
        "## Dataset",
        "",
        "Kalimat sintetis bergaya hasil Speech-to-Text, dibangun dari tabel `Pembelian_Bahan` dan "
        "`Penjualan_Detail` (zip dataset tim Data Science) serta `Pengeluaran` dari `data/Pengeluaran.csv` "
        "(kiriman terbaru tim Data Science); semuanya berlabel DUMMY. "
        "Label BIO per token: `ITEM`, `QTY`, `UNIT`, `PRICE`; jenis transaksi diklasifikasi terpisah.",
        "",
        "| Split | Kalimat |",
        "|---|---:|",
        *[f"| {k} | {v} |" for k, v in summary["dataset"]["sizes"].items()],
        "",
        "Pencegahan data leakage: split per record transaksi (record yang sama tidak muncul di dua split), "
        f"template {', '.join(sorted(VAL_ONLY_TEMPLATES))} hanya muncul di val/test dan "
        f"{', '.join(sorted(TEST_ONLY_TEMPLATES))} hanya di test, sehingga pemilihan model dan "
        "evaluasi akhir mengukur kemampuan pada pola kalimat baru.",
        "",
        f"Augmentasi (hanya train): {summary['dataset']['augmented_rows']} salinan kalimat dengan frasa konteks "
        "acak (mis. \"di pasar\", \"buat stok\") disisipkan di batas antar-span.",
        "",
        "## Tuning hyperparameter (exact match di validasi)",
        "",
        "| Model | Konfigurasi | Val exact match | Val micro F1 |",
        "|---|---|---:|---:|",
        *[f"| {t['model']} | {t['config']} | {t['exact_match']:.4f} | {t['micro_f1']:.4f} |" for t in summary["tuning"]],
        "",
        "## Hasil di data test",
        "",
        "Metrik level field (micro, gabungan 5 field). Exact match = semua field satu kalimat benar, "
        "termasuk field yang memang harus kosong.",
        "",
        "| Model | Precision | Recall | F1 | Exact match | Exact match (pola baru) |",
        "|---|---:|---:|---:|---:|---:|",
        *[_row(name, m) for name, m in test.items()],
        "",
        f"\"Pola baru\" = {test[best]['unseen_n']} kalimat test dari template yang tidak pernah dilihat "
        "saat training maupun tuning.",
        "",
        f"### Per field ({best})",
        "",
        "| Field | Precision | Recall | F1 | Support |",
        "|---|---:|---:|---:|---:|",
        *[f"| {f} | {v['precision']:.4f} | {v['recall']:.4f} | {v['f1']:.4f} | {v['support']} |"
          for f, v in test[best]["per_field"].items()],
        "",
        "## Pemilihan model",
        "",
        f"Terpilih: **{best}** ({summary['best_config']}), berdasarkan exact match tertinggi di data "
        "validasi (tie-break: micro F1). Data test hanya dipakai untuk laporan akhir.",
        "",
        *([f"Catatan: di validasi, {best} seri dengan {', '.join(summary['tied_on_validation'])} "
           "(exact match dan micro F1 sama persis). Pada seri penuh, kandidat pertama dalam urutan "
           f"pencarian ({best}) dipertahankan; data test tidak dipakai untuk memecah seri.", ""]
          if summary.get("tied_on_validation") else []),
        "CRF memodelkan transisi antar-label (mis. `B-PRICE` lalu `I-PRICE`), sehingga span "
        "multi-token seperti \"dua puluh lima ribu\" atau \"tepung terigu\" lebih konsisten "
        "dibanding LogReg yang mengklasifikasi tiap token secara terpisah.",
        "",
        "Baseline regex/aturan (`serving/predictor.py`) hanya sebagai pembanding: tidak mengenal jenis "
        "`pengeluaran` dan hanya mengenali nama barang dari katalog menu.",
        "",
        "## Contoh kesalahan (test)",
        "",
        "| Teks | Field salah (gold → prediksi) |",
        "|---|---|",
        *([f"| {e['text']} | {e['diff']} |" for e in errors] or ["| - | - |"]),
        "",
        "## Keterbatasan",
        "",
        "- Data latih sintetis dari template; performa pada ucapan asli pemilik perlu diuji ulang.",
        "- Satu kalimat = satu transaksi/satu barang. Kalimat berisi beberapa barang hanya diambil barang pertama.",
        "- Harga yang diekstrak adalah nominal yang disebut di kalimat (biasanya total), bukan hasil hitungan.",
    ]
    (REPORTS / "extraction_comparison.md").write_text("\n".join(lines) + "\n", encoding="utf-8")


def main() -> None:
    rows = build_dataset()
    with (DATA_DIR / "extraction_dataset_synthetic.jsonl").open("w", encoding="utf-8") as f:
        for r in rows:
            f.write(json.dumps(r, ensure_ascii=False) + "\n")

    train = [r for r in rows if r["split"] == "train"]
    val = [r for r in rows if r["split"] == "val"]
    test = [r for r in rows if r["split"] == "test"]

    tuning, best_per_family = [], {}
    for family, configs in CANDIDATES.items():
        for config, make in configs:
            m, _ = evaluate(fit_extractor(make, train), val)
            tuning.append({"model": family, "config": config, "exact_match": m["exact_match"], "micro_f1": m["micro"]["f1"]})
            print(f"[val] {family} {config}: EM={m['exact_match']:.4f} F1={m['micro']['f1']:.4f}")
            if family not in best_per_family or _score(m) > _score(best_per_family[family][2]):
                best_per_family[family] = (config, make, m)

    # max() menyimpan kandidat pertama bila seri penuh, jadi urutan CANDIDATES (CRF dulu) jadi tie-break terakhir.
    best = max(best_per_family, key=lambda k: _score(best_per_family[k][2]))
    tied = [k for k in best_per_family if k != best and _score(best_per_family[k][2]) == _score(best_per_family[best][2])]

    test_metrics, finals = {}, {}
    for family, (config, make, _) in best_per_family.items():
        ext = fit_extractor(make, train + val)
        test_metrics[family], preds = evaluate(ext, test)
        finals[family] = (ext, preds)
    no_aug = [r for r in train + val if not r["augmented"]]
    test_metrics[f"{best} (tanpa augmentasi)"], _ = evaluate(fit_extractor(best_per_family[best][1], no_aug), test)
    test_metrics["baseline_regex"] = score_preds(test, baseline_predict(test))

    best_ext, best_preds = finals[best]
    best_ext.save(MODEL_PATH)

    errors = []
    for r, p in zip(test, best_preds):
        diff = [f"{f}: {r['gold'][f]!r} → {p.get(f)!r}" for f in FIELDS if r["gold"][f] != p.get(f)]
        if diff:
            errors.append({"text": r["text"], "diff": "; ".join(diff)})

    summary = {
        "generated_at": datetime.now(timezone.utc).isoformat(),
        "model_version": MODEL_VERSION,
        "best_model": best,
        "best_config": best_per_family[best][0],
        "selection_rule": "max validation exact_match, then micro F1, then candidate order (crf first)",
        "tied_on_validation": tied,
        "dataset": {
            "path": "data/extraction_dataset_synthetic.jsonl",
            "sizes": {"train": len(train), "val": len(val), "test": len(test)},
            "augmented_rows": sum(r["augmented"] for r in train),
            "data_origin": "synthetic_from_dataset_dapur_fiku_dummy",
        },
        "tuning": tuning,
        "test": test_metrics,
        "test_error_count": len(errors),
    }
    (ARTIFACTS / "extraction_summary.json").write_text(json.dumps(summary, indent=2, ensure_ascii=False), encoding="utf-8")
    write_report(summary, errors[:10])

    for name, m in test_metrics.items():
        print(f"[test] {name}: P={m['micro']['precision']:.4f} R={m['micro']['recall']:.4f} "
              f"F1={m['micro']['f1']:.4f} EM={m['exact_match']:.4f} unseenEM={m['unseen_exact_match']:.4f}")
    print(f"best={best} errors={len(errors)}/{len(test)}")


if __name__ == "__main__":
    main()
