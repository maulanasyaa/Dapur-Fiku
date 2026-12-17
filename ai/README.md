# AI Service (Dapur Fiku)

Modul AI terpisah untuk capstone Dapur Fiku. Ini adalah **rumah AI engineer**: model ekstraksi transaksi (model utama), model intent, ringkasan Gen AI (Gemini), rule engine HPP deterministik, dan FastAPI serving.

> Training utama saat ini dikerjakan di workspace personal (`model-sample/model-fiku-ai`), lalu artefak/kode yang stabil dipindahkan ke sini. Folder ini **siap deploy/test**; tidak perlu retrain untuk sekadar tes deploy.

## Prinsip

- **Model ekstraksi dan model intent dilatih sendiri** (bukan API proprietary/AutoML/TF Hub sebagai model utama). Gemini hanya dipakai untuk fitur tambahan ringkasan.
- **AI tidak mengarang angka keuangan.** HPP dihitung deterministik dari data resep/bahan/biaya dan mengembalikan `trace`.
- Data yang dipakai saat ini **synthetic/dummy** (`data_origin` dicantumkan).

## Struktur

```text
ai/
  artifacts/              # model joblib + training summary (ekstraksi & intent)
  data/                   # dataset DS (zip, Pengeluaran.csv) + dataset sintetis ekstraksi & intent
  reports/                # extraction_comparison.md, model_comparison.md (intent)
  src/
    extraction/           # model utama: dataset sintetis, fitur, CRF/LogReg, train, evaluate, parse
    genai/                # gemini.py (klien REST) + summary.py (fakta, prompt, cek angka, template)
    training/dataset.py   # pembuat dataset intent
    serving/api.py        # FastAPI
    serving/predictor.py  # model intent + draf /predict
    hpp/engine.py         # kalkulasi HPP deterministik
    data_loader.py        # baca dataset DS dari zip
    menu_resolver.py
    preprocess.py
  tests/                  # pytest: ekstraksi, HPP, predict, summary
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

## Menjalankan di server (VPS)

```bash
cd ai
# Pakai venv yang sudah ada
.venv/bin/uvicorn src.serving.api:app --host 0.0.0.0 --port 8000 --reload
```

Catatan:
- `--reload` berguna saat pengembangan: perubahan kode langsung dimuat ulang. Saat produksi, hapus flag ini agar lebih hemat.
- Setelah `git pull` yang mengubah `src/` atau `artifacts/`, **restart service** (matikan proses uvicorn lalu jalankan ulang) supaya model & kode terbaru termuat.
- Cek versi model yang aktif: `curl http://localhost:8000/health` → `model_version` (mis. `fiku-extract-v0.2.0`).
- `POST /extract` kini mengembalikan `items[]` untuk beberapa barang dalam satu ucapan; field level atas tetap barang pertama untuk kompatibilitas.

## Endpoint

- `GET /health`
- `GET /menus`
- `GET /hpp/{menu_id}`
- `GET /recipe/{menu_id}`
- `POST /predict` body: `{"text":"berapa hpp klappertart"}` (model intent)
- `POST /extract` body: `{"text":"beli gula pasir 2 kg harga Rp30.000"}` (model utama, lihat di bawah)
- `POST /summary` (ringkasan Gen AI, lihat di bawah)

**Kontrak API dengan backend** (endpoint, request/response, kode error, aturan perubahan): [API_CONTRACT.md](API_CONTRACT.md).

**Dokumentasi API interaktif:** buka `/docs` (Swagger UI) atau `/redoc` setelah service jalan, mis. `http://localhost:8000/docs`. Skema OpenAPI mentah ada di `/openapi.json`. Semua endpoint bisa dicoba langsung dari `/docs`.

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
  "type_confidence": 0.972,
  "missing_fields": [],
  "model_name": "crf",
  "model_version": "fiku-extract-v0.2.0"
}
```

- `transaction_type`: `pembelian` | `penjualan` | `pengeluaran` | `null` (tidak ada entitas transaksi)
- Field yang **tidak disebut** di kalimat bernilai `null` dan masuk `missing_fields`, jadi model tidak mengarang nilai. Contoh: `"beli gula dua"` → `unit` & `price_idr` null.
- `price_idr` = nominal yang disebut di kalimat (umumnya total), bukan hasil hitungan.
- **Beberapa barang dalam satu kalimat** ("jual nastar 2 jar sama bluder 3 pcs") masuk ke `items: [{item_name, quantity, unit, price_idr, missing_fields}, ...]`. Model menandai semua span, lalu span dikelompokkan berurutan: barang baru dimulai saat label yang sama muncul lagi. Field di level atas = barang pertama (kompatibel dengan klien lama).
- Error: `422` bila `text` kosong atau lebih dari 500 karakter, `503` bila artefak model belum ada.

**Cara kerja:**
1. **Dataset**: tabel `Pembelian_Bahan` dan `Penjualan_Detail` dari zip dataset tim DS, serta `Pengeluaran` dari `data/Pengeluaran.csv` (kiriman terbaru tim DS, 181 baris; versi di dalam zip masih 31 baris). Semuanya DUMMY. Dari 1.045 transaksi ini dibuat 2.738 kalimat sintetis bergaya hasil STT ([src/extraction/dataset.py](src/extraction/dataset.py)). Hasilnya ada di `data/extraction_dataset_synthetic.jsonl`.
2. **Preprocessing & pelabelan**: huruf kecil, buang tanda baca, tokenisasi angka (`rp30.000` → `rp`, `30.000`), lalu label BIO per token: `ITEM`, `QTY`, `UNIT`, `PRICE`.
3. **Model**: tagger urutan (CRF vs LogReg per token) ditambah klasifikasi jenis transaksi (TF-IDF + LogReg). Span hasil model dikonversi ke nilai secara deterministik ("dua puluh lima ribu" → 25000, "kilo" → `kg`) di [src/extraction/parse.py](src/extraction/parse.py).
4. **Anti data leakage**: split per record transaksi, plus template kalimat khusus val dan khusus test.
5. **Keseimbangan kelas**: transaksinya tidak seimbang (penjualan 708, pengeluaran 181, pembelian 156). Karena kalimat dibuat dari template, tiap transaksi dibuatkan jumlah kalimat yang berbeda (`PER_RECORD`: penjualan 1, pembelian 4, pengeluaran 4), sehingga kalimat dasarnya seimbang: 708, 624, dan 724. Sebelum tim DS menambah data pengeluaran (v0.1.0, 31 baris), pengeluaran dibuatkan sampai 12 kalimat per transaksi.

**Perbandingan (data test, 410 kalimat)**: laporan lengkap ada di [reports/extraction_comparison.md](reports/extraction_comparison.md).

| Model | Precision | Recall | F1 | Exact match | Exact match (pola kalimat baru) |
|---|---:|---:|---:|---:|---:|
| **CRF** (terpilih) | 0.9891 | 0.9880 | 0.9885 | 0.9512 | 0.7164 |
| LogReg per token | 0.9927 | 0.9898 | 0.9913 | 0.9585 | 0.8060 |
| CRF tanpa augmentasi | 0.9891 | 0.9861 | 0.9876 | 0.9439 | 0.6716 |
| Baseline regex (lama) | 0.6153 | 0.3488 | 0.4452 | 0.0195 | 0.0000 |

"Pola kalimat baru" = 67 kalimat test dari template yang tidak pernah dilihat saat training maupun tuning. Jenis transaksi kini benar di semua 410 kalimat test; kesalahan tersisa ada di batas nama barang.

**v0.1.0 vs v0.2.0 (data test yang sama, 410 kalimat):**

| Versi | F1 | Exact match | Pola kalimat baru | Pengeluaran benar penuh |
|---|---:|---:|---:|---:|
| v0.1.0 (pengeluaran 31 baris) | 0.9767 | 0.9049 | 0.6567 | 109/144 |
| **v0.2.0** (pengeluaran 181 baris) | 0.9885 | 0.9512 | 0.7164 | 127/144 |

Angka v0.1.0 di README sebelumnya (exact match pola baru 0.8511) diukur di data test lama yang lebih kecil, jadi tidak bisa dibandingkan langsung.

**Alasan memilih CRF:** di data validasi, CRF (c1=0.0, c2=0.01) dan LogReg per token (C=0.3) **seri persis**: exact match 0.9608 dan micro F1 0.9901. Pada seri penuh, aturan pemilihan mempertahankan kandidat pertama, yaitu CRF. LogReg sedikit lebih tinggi di data test, tetapi test hanya untuk laporan dan tidak dipakai memilih model. Secara konsep, CRF memodelkan transisi antar-label, sehingga span multi-kata ("tepung terigu", "dua puluh lima ribu") lebih konsisten. Untuk memecah seri secara benar, rencananya memakai cross-validation di data latih dan validasi.

**Tuning & augmentasi:** grid `c1`/`c2` (CRF) dan `C` (LogReg) dicari di validasi. Augmentasi (menyisipkan frasa "di pasar", "buat stok", dst.) menaikkan exact match dari 0.9439 ke 0.9512, dan pada pola kalimat baru dari 0.6716 ke 0.7164.

**Keterbatasan:**
- Data latih sintetis. Akurasi pada ucapan asli pemilik perlu diuji ulang bersama UMKM.
- Kalimat dengan beberapa barang dipecah per barang, tetapi jenis transaksinya tetap satu per kalimat ("jual nastar ... dan beli gula ..." ikut satu jenis). Data latih belum berisi kalimat multi-barang, jadi pemecahan ini belum masuk metrik di atas.
- Kata kerja yang tidak pernah dilihat (mis. "kulakan") kadang ikut terbaca sebagai nama barang.
- Pola "biaya ... bulan ini" membuat "bulan" ikut terbaca sebagai nama barang ("ongkir bulan").
- Kalimat tanpa kata kerja ("parkir dua ribu") sering kehilangan nama barang.
- Barang yang mirip kemasan penjualan ("beli kardus 20 pcs") bisa salah jenis menjadi penjualan.
- Sesuai data tim DS, pembelian keperluan operasional seperti "beli gas elpiji" tercatat sebagai pengeluaran, bukan pembelian bahan.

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
  "model": "gemini-flash-lite-latest",
  "fallback_reason": null,
  "facts": {"total_penjualan_idr": 200000, "selisih_idr": 50000, "...": "..."},
  "prompt": "Periode: ...",
  "llm_output": "...",
  "generated_at": "2026-11-28T09:00:00+00:00"
}
```

`prompt` dan `llm_output` disediakan agar backend bisa menyimpan **riwayat Gen AI** ke database (request, respons, waktu).

**Konfigurasi:** set `GEMINI_API_KEY` (dan opsional `GEMINI_MODEL`, default `gemini-flash-lite-latest`) di environment Cloud Run. API key hanya ada di service ini, tidak di frontend. Untuk lokal:

```bash
cp .env.example .env   # isi GEMINI_API_KEY
uvicorn src.serving.api:app --reload --port 8000 --env-file .env
```

Uji dengan data DS bulan Oktober 2026 (725 transaksi, pengeluaran dari `data/Pengeluaran.csv` terbaru): total penjualan Rp27.383.000, pembelian Rp13.632.700, pengeluaran Rp8.696.000, dan selisih Rp5.054.300. Semua angka ini sama dengan hitungan pandas langsung dari tabel.

## Sumber Data, Library, dan API

### Dataset

| Dataset | Sumber | Status | Dipakai untuk |
|---|---|---|---|
| `data/dataset-dapur-fiku.zip` (`Master_Menu`, `Master_Bahan`, `Resep_Detail`, `HPP_Menu`, `Master_Pelanggan`, `Pembelian_Bahan`, `Penjualan_Detail`) | Tim Data Science A26-CS073 | **Dummy**, dibuat mengikuti format usaha Dapur Fiku, bukan transaksi asli | HPP, resolusi menu, bahan kalimat ekstraksi |
| `data/Pengeluaran.csv` (181 baris) | Tim Data Science A26-CS073 (versi terbaru, menggantikan versi 31 baris di zip) | **Dummy** | Bahan kalimat ekstraksi jenis pengeluaran |
| `data/Master Data Dapur Fiku.xlsx` | Tim Data Science A26-CS073 (versi Excel dari dataset yang sama: 11 sheet, isinya sama dengan CSV di zip) | **Dummy** | Salinan rujukan/eksplorasi; kode training & serving membaca versi zip + `Pengeluaran.csv` |
| `data/extraction_dataset_synthetic.jsonl` (2.738 kalimat) | Dibuat tim AI dari dataset DS di atas dengan template kalimat bergaya hasil STT ([src/extraction/dataset.py](src/extraction/dataset.py)) | **Sintetis** | Latih/validasi/uji model ekstraksi |
| `data/intent_dataset_synthetic.csv` (741 kalimat) | Dibuat tim AI dari data menu dengan template ([src/training/dataset.py](src/training/dataset.py)) | **Sintetis** (kolom `data_origin`) | Latih/uji model intent |

Tidak ada data pribadi pelanggan atau rekaman suara asli yang dipakai untuk melatih model. Seluruh angka di dataset tidak boleh dianggap sebagai kondisi keuangan nyata Dapur Fiku.

### Model buatan tim

| Model | Metode | Laporan |
|---|---|---|
| Ekstraksi transaksi (utama) | CRF (sklearn-crfsuite) + TF-IDF/LogReg untuk jenis transaksi | [reports/extraction_comparison.md](reports/extraction_comparison.md) |
| Intent (6 intent: `catat_pembelian`, `catat_penjualan`, `tanya_hpp`, `tanya_resep`, `tanya_riwayat`, `lain_lain`) | TF-IDF + LinearSVC, dibandingkan dengan LogReg dan ComplementNB (macro F1 0.9638 vs 0.6582 vs 0.7909) | [reports/model_comparison.md](reports/model_comparison.md) |

### API dan layanan eksternal

| API / layanan | Dipakai untuk | Catatan |
|---|---|---|
| [Gemini API](https://ai.google.dev/gemini-api/docs) (`generateContent`, default `gemini-flash-lite-latest`) | Narasi ringkasan di `/summary` | API key hanya di service ini. Tanpa key, otomatis memakai template |
| [Web Speech API](https://developer.mozilla.org/en-US/docs/Web/API/Web_Speech_API) (`SpeechRecognition`, `id-ID`) | Speech-to-Text di browser (frontend, `useSpeechRecognition.ts`) | Model STT siap pakai dari browser. Hasil teks diteruskan ke `/extract` dan bisa dikoreksi user |
| [Google Cloud Run](https://cloud.google.com/run/docs) | Hosting service ini | Lihat bagian deploy |

### Library Python ([requirements.txt](requirements.txt))

| Library | Fungsi |
|---|---|
| [FastAPI](https://fastapi.tiangolo.com/), [Uvicorn](https://www.uvicorn.org/), [Pydantic](https://docs.pydantic.dev/) | REST API, server ASGI, validasi request |
| [scikit-learn](https://scikit-learn.org/) | TF-IDF, LogReg, LinearSVC, ComplementNB, metrik evaluasi |
| [sklearn-crfsuite](https://sklearn-crfsuite.readthedocs.io/) | Model CRF untuk ekstraksi |
| [pandas](https://pandas.pydata.org/), [NumPy](https://numpy.org/) | Membaca dan mengolah dataset |
| [joblib](https://joblib.readthedocs.io/) | Menyimpan/memuat artefak model |
| [httpx](https://www.python-httpx.org/) | Klien HTTP ke Gemini API |
| [pytest](https://docs.pytest.org/) (dev) | Pengujian |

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
