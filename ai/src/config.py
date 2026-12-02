from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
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
