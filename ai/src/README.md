# `ai/src` — Modul AI Service

Ringkasan isi modul. Dokumentasi lengkap (cara jalan, dataset, training, deploy): [../README.md](../README.md).

| Path | Isi |
|---|---|
| `config.py` | Path data/artefak/laporan, `MODEL_VERSION`, `AI_SERVICE_KEY`, load `ai/.env` |
| `preprocess.py` | Normalisasi teks & alias satuan (`normalize_text`, `PreprocessTransformer`) |
| `data_loader.py` | Baca dataset DS dari zip (`Master_Menu`, `Master_Bahan`, `Resep_Detail`, `HPP_Menu`, `Master_Pelanggan`) |
| `menu_resolver.py` | Cocokkan nama menu di kalimat dengan katalog |
| `extraction/` | Model utama: `dataset.py` (dataset sintetis + label BIO), `features.py`, `models.py` (CRF vs LogReg), `train.py`, `evaluate.py`, `parse.py` (tokenisasi & parse angka), `extractor.py` (inference) |
| `training/dataset.py` | Pembuat dataset intent sintetis |
| `genai/gemini.py` | Klien Gemini REST (`generateContent`) |
| `genai/summary.py` | Fakta deterministik, prompt terstruktur, cek angka, fallback template |
| `hpp/engine.py` | Rule engine HPP deterministik |
| `serving/api.py` | FastAPI: `/health`, `/menus`, `/hpp/{menu_id}`, `/recipe/{menu_id}`, `/predict`, `/extract`, `/summary` |
| `serving/predictor.py` | Model intent + resolver menu + jawaban Tanya |

Tes: `ai/tests/` (pytest). Jalankan dari folder `ai/`: `pytest -q`.
