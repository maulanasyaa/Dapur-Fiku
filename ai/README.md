# AI Service (Dapur Fiku)

Modul AI terpisah untuk capstone Dapur Fiku. Ini adalah **rumah AI engineer**: model intent, rule engine HPP deterministik, dan FastAPI serving.

> Training utama saat ini dikerjakan di workspace personal (`model-sample/model-fiku-ai`), lalu artefak/kode yang stabil dipindahkan ke sini. Folder ini **siap deploy/test**; tidak perlu retrain untuk sekadar tes deploy.

## Prinsip

- **Model intent dilatih sendiri** (bukan API proprietary/AutoML/TF Hub sebagai model utama).
- **AI tidak mengarang angka keuangan.** HPP dihitung deterministik dari data resep/bahan/biaya dan mengembalikan `trace`.
- Data yang dipakai saat ini **synthetic/dummy** (`data_origin` dicantumkan).

## Struktur

```text
ai/
  artifacts/              # model joblib + training summary
  data/                   # dataset sintetis intent
  reports/                # model comparison
  src/
    serving/api.py        # FastAPI
    serving/predictor.py
    hpp/engine.py         # kalkulasi HPP deterministik
    menu_resolver.py
    preprocess.py
  tests/
  requirements.txt        # standar pip
  requirements-dev.txt
  Dockerfile              # untuk Cloud Run
```

## Jalankan lokal (standar Python, tanpa uv)

```bat
cd ai
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements-dev.txt
pytest -q
uvicorn src.serving.api:app --reload --port 8000
```

Linux/macOS:

```bash
cd ai
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements-dev.txt
pytest -q
uvicorn src.serving.api:app --reload --port 8000
```

## Endpoint

- `GET /health`
- `GET /menus`
- `GET /hpp/{menu_id}`
- `GET /recipe/{menu_id}`
- `POST /predict` body: `{"text":"berapa hpp klappertart"}`

## Model Ekstraksi Transaksi (model utama)

**Masalah:** pemilik Dapur Fiku sering menunda pencatatan karena harus mengetik semua detail. Dengan model ini, cukup ucapkan atau ketik satu kalimat, lalu model mengubahnya menjadi draf transaksi yang diperiksa pemilik sebelum disimpan.

**Alur input suara:**

```text
🎤 suara → Speech-to-Text (Web Speech API di browser, model siap pakai) → teks
        → POST /extract (model CRF buatan tim) → draf JSON → dicek/dikoreksi user → disimpan backend
```

STT memakai layanan siap pakai (diizinkan, karena model ekstraksi dilatih sendiri). Input ketik manual memakai endpoint yang sama.

**Contoh:** `POST /extract` dengan body `{"text": "beli gula pasir 2 kg harga Rp30.000"}`

```json
{
  "transaction_type": "pembelian",
  "item_name": "gula pasir",
  "quantity": 2,
  "unit": "kg",
  "price_idr": 30000,
  "type_confidence": 0.97,
  "missing_fields": [],
  "model_name": "crf",
  "model_version": "fiku-extract-v0.1.0"
}
```

- `transaction_type`: `pembelian` | `penjualan` | `pengeluaran` | `null` (tidak ada entitas transaksi)
- Field yang **tidak disebut** di kalimat bernilai `null` dan masuk `missing_fields`, jadi model tidak mengarang nilai. Contoh: `"beli gula dua"` → `unit` & `price_idr` null.
- `price_idr` = nominal yang disebut di kalimat (umumnya total), bukan hasil hitungan.
- Error: `422` bila `text` kosong atau lebih dari 500 karakter, `503` bila artefak model belum ada.

**Cara kerja:**
1. **Dataset**: dari tabel `Pembelian_Bahan`, `Pengeluaran`, `Penjualan_Detail` (dataset tim DS, DUMMY) dibuat kalimat sintetis bergaya hasil STT ([src/extraction/dataset.py](src/extraction/dataset.py)). Hasilnya ada di `data/extraction_dataset_synthetic.jsonl`.
2. **Preprocessing & pelabelan**: huruf kecil, buang tanda baca, tokenisasi angka (`rp30.000` → `rp`, `30.000`), lalu label BIO per token: `ITEM`, `QTY`, `UNIT`, `PRICE`.
3. **Model**: tagger urutan (CRF vs LogReg per token) ditambah klasifikasi jenis transaksi (TF-IDF + LogReg). Span hasil model dikonversi ke nilai secara deterministik ("dua puluh lima ribu" → 25000, "kilo" → `kg`) di [src/extraction/parse.py](src/extraction/parse.py).
4. **Anti data leakage**: split per record transaksi, plus template kalimat khusus val dan khusus test.

**Perbandingan (data test, 338 kalimat)**: laporan lengkap ada di [reports/extraction_comparison.md](reports/extraction_comparison.md).

| Model | Precision | Recall | F1 | Exact match | Exact match (pola kalimat baru) |
|---|---:|---:|---:|---:|---:|
| **CRF** (terpilih) | 0.9917 | 0.9876 | 0.9897 | 0.9527 | 0.8511 |
| LogReg per token | 0.9883 | 0.9849 | 0.9866 | 0.9408 | 0.8298 |
| CRF tanpa augmentasi | 0.9917 | 0.9876 | 0.9897 | 0.9527 | 0.8298 |
| Baseline regex (lama) | 0.6600 | 0.3847 | 0.4861 | 0.0178 | 0.0000 |

**Alasan memilih CRF:** exact match validasi tertinggi (0.9637 vs 0.9355). CRF memodelkan transisi antar-label, sehingga span multi-kata ("tepung terigu", "dua puluh lima ribu") lebih konsisten. Pemilihan model memakai data validasi, sedangkan test hanya untuk laporan.

**Tuning & augmentasi:** grid `c1`/`c2` (CRF) dan `C` (LogReg) dicari di validasi. Augmentasi (menyisipkan frasa "di pasar", "buat stok", dst.) **efeknya kecil**: exact match keseluruhan sama, dan pada pola kalimat baru naik 0.83 → 0.85. Kenaikan terbesar justru datang dari fitur kata sambung dan template latih yang lebih beragam (exact match pola baru 0.54 → 0.85).

**Keterbatasan:**
- Data latih sintetis. Akurasi pada ucapan asli pemilik perlu diuji ulang bersama UMKM.
- Satu kalimat = satu barang. Kalimat dengan beberapa barang hanya mengambil barang pertama.
- Kata kerja yang tidak pernah dilihat (mis. "kulakan") kadang ikut terbaca sebagai nama barang.
- Barang yang mirip kemasan penjualan ("beli kardus 20 pcs") bisa salah jenis menjadi penjualan.

**Latih ulang:**

```bash
python -m src.extraction.train   # menulis artifacts/extraction_model.joblib, artifacts/extraction_summary.json, reports/extraction_comparison.md
```

Library: scikit-learn, sklearn-crfsuite (CRF), pandas, FastAPI.

## Ringkasan Gen AI (Gemini)

Fitur pendukung: narasi ringkasan penjualan dan pengeluaran untuk pemilik. Fitur ini **tidak** menggantikan model ekstraksi.

**Prinsip: Gemini tidak menghitung angka.**
1. Total, selisih, produk terlaris, dan biaya terbesar dihitung deterministik di [src/genai/summary.py](src/genai/summary.py).
2. Gemini hanya merangkai FAKTA tersebut menjadi narasi. Prompt-nya terstruktur: system instruction berisi aturan, ditambah 1 contoh few-shot.
3. Setiap angka di narasi Gemini dicek ke FAKTA. Bila ada angka asing (mis. persentase hasil hitung sendiri), narasi **ditolak** dan diganti ringkasan template.

**Fallback ke template** (`source: "template"`) dengan `fallback_reason`:
`no_api_key`, `timeout`, `quota_exceeded`, `api_error`, `blocked`, `empty_response`, `incomplete_response`, `unverified_numbers`.
Endpoint selalu menjawab 200 dengan ringkasan, sehingga aplikasi tidak crash saat Gemini bermasalah. Kegagalan dicatat di log `fiku.genai`.

**Request:** `POST /summary`

```json
{
  "period_label": "Oktober 2026",
  "transactions": [
    {"transaction_type": "penjualan", "item_name": "nastar", "quantity": 2, "unit": "jar", "price_idr": 200000, "date": "2026-10-01"},
    {"transaction_type": "pengeluaran", "item_name": "listrik", "price_idr": 150000, "date": "2026-10-05"}
  ]
}
```

Skema transaksi sama dengan output `/extract` (setelah dikoreksi user), ditambah `date`. Maksimal 5.000 transaksi. Input tidak valid menghasilkan `422`.

**Response (ringkas):**

```json
{
  "summary": "Bu, selama Oktober 2026 penjualan ...",
  "source": "gemini",
  "model": "gemini-3.8-flash",
  "fallback_reason": null,
  "facts": {"total_penjualan_idr": 200000, "selisih_idr": 50000, "...": "..."},
  "prompt": "Periode: ...",
  "llm_output": "...",
  "generated_at": "2026-11-28T09:00:00+00:00"
}
```

`prompt` dan `llm_output` disediakan agar backend bisa menyimpan **riwayat Gen AI** ke database (request, respons, waktu).

**Konfigurasi:** set `GEMINI_API_KEY` (dan opsional `GEMINI_MODEL`, default `gemini-3.8-flash`) di environment Cloud Run. API key hanya ada di service ini, tidak di frontend. Untuk lokal:

```bash
cp .env.example .env   # isi GEMINI_API_KEY
uvicorn src.serving.api:app --reload --port 8000 --env-file .env
```

Uji dengan data DS bulan Oktober 2026 (618 transaksi): total penjualan Rp27.383.000, pembelian Rp13.632.700, pengeluaran Rp2.369.000, dan selisih Rp11.381.300. Semua angka ini sama dengan hitungan pandas langsung dari tabel.

## Deploy ke GCP Cloud Run

Cloud Run cocok karena FastAPI service terpisah, containerized, dan bisa scale-to-zero.

### Prasyarat
- GCP project + billing aktif (Cloud Run punya free tier, tapi akun GCP tetap perlu billing/project setup).
- `gcloud` CLI terinstall dan login.

### Deploy cepat (source deploy)

Dari folder `ai/`:

```bash
gcloud auth login
gcloud config set project <PROJECT_ID>
gcloud services enable run.googleapis.com cloudbuild.googleapis.com artifactregistry.googleapis.com

gcloud run deploy dapur-fiku-ai \
  --source . \
  --region asia-southeast2 \
  --allow-unauthenticated \
  --port 8080 \
  --memory 512Mi \
  --cpu 1 \
  --min-instances 0 \
  --max-instances 1
```

Catatan:
- `--allow-unauthenticated` untuk demo cepat. Untuk produksi/internal, batasi akses dan panggil lewat backend.
- Cloud Run set env `PORT`; Dockerfile sudah pakai `${PORT:-8080}`.
- Model `.joblib` ikut di image saat ini (ukuran kecil). Untuk model besar, pindahkan ke GCS/artifact registry pattern.

### Setelah deploy

Ambil URL Cloud Run, lalu set di backend Dapur-Fiku:

```env
AI_SERVICE_URL=https://<service>-<hash>-as.a.run.app
```

Backend sebaiknya jadi gateway; frontend tidak memanggil AI service langsung.

## Catatan untuk uv users (opsional, lokal saja)

Kalau kamu pakai `uv`, itu OK untuk lokal. `uv.lock`/`.uv/` sudah di-gitignore agar tidak mengganggu workflow `pip/venv` tim.
