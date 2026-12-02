# Model Comparison Report

Generated: 2026-11-28T06:43:01.117863+00:00

Dataset: `intent_dataset_synthetic.csv` (741 rows, synthetic)

## Results

| Model | Type | Accuracy | Macro F1 | Weighted F1 | Notes |
|---|---|---:|---:|---:|---|
| tfidf_linear_svc | sklearn | 0.9933 | 0.9638 | 0.9927 | best |
| tfidf_logreg | sklearn | 0.9664 | 0.6582 | 0.9502 |  |
| tfidf_complement_nb | sklearn | 0.9732 | 0.7909 | 0.9661 |  |

## Selection

Selected: **tfidf_linear_svc** (`max macro_f1, then accuracy`)

## Notes

- Data pelatihan adalah sintetis dari template + istilah menu/bahan dataset Dapur Fiku.
- Model AI tidak menghitung HPP/harga; perhitungan keuangan dilakukan rule engine deterministik.
- TFJS export disertakan untuk opsi integrasi browser; FastAPI tetap jalur serving utama.