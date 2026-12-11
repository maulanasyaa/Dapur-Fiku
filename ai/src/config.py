from pathlib import Path
import os
from dotenv import load_dotenv

ROOT = Path(__file__).resolve().parents[1]
# Muat variabel dari ai/.env (jika ada) sebelum dibaca os.getenv.
load_dotenv(ROOT / ".env")
WORKSPACE = ROOT.parents[1]
DATA_DIR = ROOT / "data"
ARTIFACTS = ROOT / "artifacts"
REPORTS = ROOT / "reports"

# Prefer bundled data in ai/data, fallback to workspace root for local dev
DATASET_ZIP = DATA_DIR / "dataset-dapur-fiku.zip"
if not DATASET_ZIP.exists():
    DATASET_ZIP = WORKSPACE / "dataset-dapur-fiku.zip"

INTENTS = [
    "catat_pembelian",
    "catat_penjualan",
    "tanya_hpp",
    "tanya_resep",
    "tanya_riwayat",
    "lain_lain",
]

MODEL_VERSION = "fiku-intent-v1.0.0"
RANDOM_SEED = 2026

# Token/header bersama antar-service. Bila kosong, endpoint AI tetap terbuka
# (untuk dev/demo). Set di produksi agar hanya backend yang bisa memanggil.
AI_SERVICE_KEY = os.getenv("AI_SERVICE_KEY") or None
