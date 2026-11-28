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
