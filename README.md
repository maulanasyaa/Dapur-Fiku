# Dapur Fiku

Aplikasi pencatatan transaksi (suara/manual), perhitungan HPP, dan ringkasan keuangan untuk UMKM kue & minuman rumahan.
Capstone **Asah 2026 — Tim A26-CS073**.

Repo ini berisi tiga bagian:

| Folder | Isi | Stack |
|---|---|---|
| `ai/` | Model AI (ekstraksi transaksi, intent), ringkasan Gen AI, rule engine HPP, REST API serving | Python, FastAPI, scikit-learn, sklearn-crfsuite, httpx |
| `backend/` | REST API aplikasi + gateway ke AI service | Node.js 24, Express 5 (ESM), TypeScript, Prisma, PostgreSQL, Vitest |
| `frontend/` | Antarmuka web (input suara/ketik, HPP, stok, riwayat, dashboard, Tanya) | React, TypeScript, Vite, Tailwind/shadcn, Axios |

## Permasalahan yang diselesaikan

Pemilik Dapur Fiku sering menunda pencatatan transaksi karena harus mengetik semua detail (nama barang, jumlah, satuan, harga). Akibatnya catatan keuangan tidak lengkap dan HPP/margin sulit dihitung.

**Solusi:** pemilik cukup mengucapkan atau mengetik satu kalimat, lalu model AI mengubahnya menjadi **draf transaksi terstruktur** (jenis transaksi, nama barang, jumlah, satuan, harga) yang diperiksa/dikoreksi dulu sebelum disimpan. Model tidak mengarang nilai: field yang tidak disebut bernilai `null` dan masuk `missing_fields`. Angka keuangan (HPP, total, selisih) dihitung deterministik, bukan oleh AI.

Alur input suara:

```text
suara -> Speech-to-Text (Web Speech API di browser) -> teks
      -> POST /extract (model CRF buatan tim) -> draf JSON -> dicek user -> disimpan backend
```

## Komponen AI

| Komponen | Metode | Kode |
|---|---|---|
| Model ekstraksi transaksi (utama) | CRF (`sklearn-crfsuite`) untuk label BIO per token `ITEM/QTY/UNIT/PRICE` + TF-IDF/LogReg untuk jenis transaksi (`pembelian`/`penjualan`/`pengeluaran`), versi `fiku-extract-v0.2.0` | `ai/src/extraction/` |
| Model intent (fitur Tanya) | TF-IDF + LinearSVC, 6 intent: `catat_pembelian`, `catat_penjualan`, `tanya_hpp`, `tanya_resep`, `tanya_riwayat`, `lain_lain` | `ai/src/serving/predictor.py` |
| Ringkasan Gen AI | Gemini API (`generateContent`, default `gemini-flash-lite-latest`), prompt terstruktur (system instruction + few-shot), cek angka anti-halusinasi, fallback template | `ai/src/genai/` |
| HPP & resep | Rule engine deterministik dari data bahan/resep/biaya, mengembalikan `trace` | `ai/src/hpp/engine.py` |

Data dari tim Data Science **dummy/sintetis** (`data_origin` dicantumkan di output model); tidak ada data pribadi pelanggan atau rekaman suara asli yang dipakai melatih model.

## Tahapan preprocessing

1. **Normalisasi teks** (`ai/src/preprocess.py`): huruf kecil, hapus tanda baca, normalisasi mata uang (`rp30.000` -> `rp 30.000`), samakan alias satuan (`kilo` -> `kg`, `ltr` -> `liter`).
2. **Tokenisasi & parsing angka** (`ai/src/extraction/parse.py`): regex token angka/kata; angka Indonesia (`30.000`, `dua puluh lima ribu`) di-parse ke integer.
3. **Pelabelan BIO** (`ai/src/extraction/dataset.py`): kalimat sintetis bergaya hasil STT dilabeli per token `B-/I-ITEM`, `QTY`, `UNIT`, `PRICE`.
4. **Ekstraksi fitur** (`ai/src/extraction/features.py`): bentuk kata, konteks +/-2 token, flag angka/unit/cue harga tanpa daftar nama barang (agar bisa mengenali barang baru).
5. **Split anti-leakage**: split per record transaksi + template khusus validasi/test; augmentasi frasa konteks hanya di train.
6. Saat inference, teks ditokenisasi/dinormalisasi dengan modul yang sama (`ai/src/extraction/extractor.py`, `ai/src/serving/predictor.py`).

## Perbandingan model & alasan pemilihan

Data uji 410 kalimat (detail: `ai/reports/extraction_comparison.md`):

| Model ekstraksi | Precision | Recall | F1 | Exact match | Exact match (pola kalimat baru) |
|---|---:|---:|---:|---:|---:|
| **CRF** (terpilih) | 0.9891 | 0.9880 | 0.9885 | 0.9512 | 0.7164 |
| LogReg per token | 0.9927 | 0.9898 | 0.9913 | 0.9585 | 0.8060 |
| CRF tanpa augmentasi | 0.9891 | 0.9861 | 0.9876 | 0.9439 | 0.6716 |
| Baseline regex (lama) | 0.6153 | 0.3488 | 0.4452 | 0.0195 | 0.0000 |

**Alasan memilih CRF:** pemilihan memakai data validasi (bukan test). Di validasi CRF dan LogReg seri persis (exact match 0.9608, micro F1 0.9901), sehingga tie-break mempertahankan kandidat pertama (CRF). Secara konsep CRF memodelkan transisi antar-label sehingga span multi-kata ("tepung terigu", "dua puluh lima ribu") lebih konsisten. Tuning hyperparameter (grid `c1`/`c2` CRF, `C` LogReg) dan augmentasi dijelaskan di `ai/README.md` dan `ai/reports/extraction_comparison.md`.

Model intent (data uji 149 kalimat, detail: `ai/reports/model_comparison.md`):

| Model | Accuracy | Macro F1 | Weighted F1 |
|---|---:|---:|---:|
| **tfidf_linear_svc** (terpilih) | 0.9933 | 0.9638 | 0.9927 |
| tfidf_logreg | 0.9664 | 0.6582 | 0.9502 |
| tfidf_complement_nb | 0.9732 | 0.7909 | 0.9661 |

Dipilih `tfidf_linear_svc` karena macro F1 tertinggi.

## Sumber data, library, dan API

Detail lengkap per file: `ai/README.md` bagian "Sumber Data, Library, dan API".

| Item | Sumber | Status |
|---|---|---|
| `ai/data/dataset-dapur-fiku.zip` (Master_Menu, Master_Bahan, Resep_Detail, HPP_Menu, Master_Pelanggan, Pembelian_Bahan, Penjualan_Detail, Pengeluaran, dll.) | Tim Data Science A26-CS073 | Dummy |
| `ai/data/Pengeluaran.csv` (181 baris) | Tim Data Science A26-CS073 (versi terbaru) | Dummy |
| `ai/data/Master Data Dapur Fiku.xlsx` | Tim Data Science A26-CS073 (versi Excel dataset yang sama) | Dummy, rujukan |
| `ai/data/extraction_dataset_synthetic.jsonl` (2.738 kalimat) | Dibuat tim AI dari tabel DS di atas (`ai/src/extraction/dataset.py`) | Sintetis |
| `ai/data/intent_dataset_synthetic.csv` (741 kalimat) | Dibuat tim AI (`ai/src/training/dataset.py`) | Sintetis |
| Gemini API (`generateContent`) | Google — https://ai.google.dev/gemini-api/docs | Proprietary |
| Web Speech API (`SpeechRecognition`, `id-ID`) | Browser — https://developer.mozilla.org/en-US/docs/Web/API/Web_Speech_API | Siap pakai |
| Google Cloud Run | https://cloud.google.com/run/docs | Hosting AI service |

Library Python utama: FastAPI, Uvicorn, Pydantic, scikit-learn, sklearn-crfsuite, pandas, NumPy, joblib, httpx, pytest (`ai/requirements.txt`).

## Serving REST API (FastAPI) & integrasi

Service AI ada di `ai/src/serving/api.py` dan **hanya dipanggil backend** (frontend tidak akses langsung):

- `POST /extract` — teks -> draf transaksi (input suara & ketik)
- `POST /predict` — pertanyaan -> intent (fitur Tanya)
- `POST /summary` — transaksi -> narasi ringkasan (Gemini, fallback template)
- `GET /health`, `/menus`, `/hpp/{menu_id}`, `/recipe/{menu_id}`, `/docs` (Swagger UI)

Kontrak API (endpoint, request/response, kode error, autentikasi `X-AI-Service-Key`): `ai/API_CONTRACT.md`.
Integrasi backend: `backend/src/services/ai.service.ts`, route `/api/v1/ai/*` (`backend/src/routes/ai.routes.ts`), env `AI_SERVICE_URL` (`backend/src/config/env.ts`).
Pemanggil frontend: `/ai/extract` (`frontend/src/components/transactions/VoicePanel.tsx`), `/ai/predict` (`frontend/src/components/tanya/TanyaDialog.tsx`), `/ai/summary` (`frontend/src/components/transaction-history/SummaryDialog.tsx`).

***Status deploy online AI service:** Berjalan di VPS produksi (Tailscale Funnel). Dockerfile (`ai/Dockerfile`) dan panduan Cloud Run (`ai/README.md` bagian "Deploy ke GCP Cloud Run") tetap tersedia sebagai alternatif deploy.

```text
AI_SERVICE_URL = [https://hermes-vps.taildc04d6.ts.net/ai](https://hermes-vps.taildc04d6.ts.net/ai)
Cek            = GET /ai/health | Swagger UI di /ai/docs
Endpoint       = POST /ai/extract, POST /ai/predict, POST /ai/summary
## Cara menjalankan

```bash
# Backend (port 3000)
cd backend && npm install && cp .env.example .env && npm run dev

# Frontend (port 5173)
cd frontend && npm install && npm run dev

# AI service (port 8000)
cd ai
python -m venv .venv
.venv\Scripts\activate        # Windows (Linux/macOS: source .venv/bin/activate)
pip install -r requirements-dev.txt
uvicorn src.serving.api:app --reload --port 8000
```

Backend membaca `AI_SERVICE_URL` (default `http://127.0.0.1:8000`). Tanpa `GEMINI_API_KEY`, `/summary` otomatis memakai ringkasan template.

## Pengujian

```bash
cd ai && pytest -q            # 68 passed: ekstraksi, HPP, predict, summary, auth API
cd backend && npm test        # Vitest
```

## Dokumen lain

- `ai/README.md` — detail model, dataset, training, tuning, keterbatasan, deploy
- `ai/API_CONTRACT.md` — kontrak API AI service <-> backend
- `ai/reports/extraction_comparison.md` — laporan perbandingan model ekstraksi
- `ai/reports/model_comparison.md` — laporan perbandingan model intent
- `README.md` (ini) — ringkasan proyek & checklist MVP
