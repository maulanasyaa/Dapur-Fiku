from __future__ import annotations

import datetime as dt
from typing import Annotated, Literal

from fastapi import Depends, FastAPI, Header, HTTPException
from pydantic import BaseModel, Field, StringConstraints

from ..config import AI_SERVICE_KEY, MODEL_VERSION
from ..data_loader import load_fiku_data
from ..extraction.extractor import MODEL_PATH as EXTRACTION_MODEL_PATH
from ..extraction.extractor import TransactionExtractor
from ..genai.gemini import client_from_env
from ..genai.summary import summarize
from ..hpp.engine import compute_hpp_from_materials
from .predictor import IntentPredictor

app = FastAPI(title="Model Fiku AI", version=MODEL_VERSION)
predictor: IntentPredictor | None = None
_data = None
_extractor: TransactionExtractor | None = None


def require_ai_key(
    x_ai_service_key: str | None = Header(default=None),
) -> None:
    """Wajibkan header `X-AI-Service-Key` bila AI_SERVICE_KEY diset.

    Jika key tidak dikonfigurasi (dev/demo), endpoint tetap terbuka.
    """
    if AI_SERVICE_KEY and x_ai_service_key != AI_SERVICE_KEY:
        raise HTTPException(status_code=401, detail="AI service key tidak sah")


def get_extractor() -> TransactionExtractor:
    global _extractor
    if _extractor is None:
        if not EXTRACTION_MODEL_PATH.exists():
            raise HTTPException(status_code=503, detail="Model ekstraksi belum tersedia. Jalankan: python -m src.extraction.train")
        _extractor = TransactionExtractor.load(EXTRACTION_MODEL_PATH)
    return _extractor


def get_predictor() -> IntentPredictor:
    global predictor
    if predictor is None:
        predictor = IntentPredictor()
    return predictor


def get_data():
    global _data
    if _data is None:
        _data = load_fiku_data()
    return _data


class PredictRequest(BaseModel):
    text: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=500)] = Field(
        description="Teks/hasil STT dari pengguna"
    )


@app.get("/health")
def health():
    p = get_predictor()
    return {"status": "ok", "model_version": MODEL_VERSION, "model_name": p.model_name, "model_type": p.model_type}


@app.get("/menus")
def menus():
    data = get_data()
    cols = ["menu_id", "menu_name", "sales_unit", "catalog_selling_price_idr", "menu_category", "data_origin"]
    return {"items": data.menu[cols].to_dict("records"), "count": int(len(data.menu))}


@app.get("/hpp/{menu_id}")
def hpp(menu_id: str):
    data = get_data()
    try:
        result = compute_hpp_from_materials(data, menu_id)
    except KeyError as e:
        raise HTTPException(status_code=404, detail=str(e))
    return result.to_dict()


@app.get("/recipe/{menu_id}")
def recipe(menu_id: str):
    data = get_data()
    rows = data.resep[data.resep["menu_id"] == menu_id]
    if rows.empty:
        raise HTTPException(status_code=404, detail=f"Resep tidak ditemukan: {menu_id}")
    menu = data.menu[data.menu["menu_id"] == menu_id].iloc[0].to_dict()
    return {
        "menu_id": menu_id,
        "menu_name": menu.get("menu_name"),
        "batch_yield_qty": menu.get("batch_yield_qty"),
        "sales_unit": menu.get("sales_unit"),
        "items": rows[["material_id","material_name","quantity_per_batch","unit","cost_per_unit_idr","ingredient_cost_per_batch_idr"]].to_dict("records"),
        "data_origin": "synthetic_from_dataset_dapur_fiku",
    }


@app.post("/predict", dependencies=[Depends(require_ai_key)])
def predict(req: PredictRequest):
    p = get_predictor()
    return p.predict(req.text)


class ExtractRequest(BaseModel):
    text: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=500)] = Field(
        description="Teks transaksi dari STT atau ketikan, contoh: 'beli gula 2 kg 30 ribu'"
    )


@app.post("/extract", dependencies=[Depends(require_ai_key)])
def extract(req: ExtractRequest):
    """Draf transaksi terstruktur. Field yang tidak disebut di teks bernilai null dan masuk missing_fields."""
    return get_extractor().extract(req.text)


class TransactionIn(BaseModel):
    """Transaksi tersimpan (skema sama dengan hasil /extract setelah dikoreksi user)."""

    transaction_type: Literal["penjualan", "pembelian", "pengeluaran"]
    item_name: str | None = Field(default=None, max_length=200)
    quantity: float | None = Field(default=None, ge=0)
    unit: str | None = Field(default=None, max_length=50)
    price_idr: int | None = Field(default=None, ge=0)
    date: dt.date | None = None


class SummaryRequest(BaseModel):
    transactions: list[TransactionIn] = Field(min_length=1, max_length=5000)
    period_label: str | None = Field(default=None, max_length=100, description="Contoh: 'Oktober 2026'")


@app.post("/summary", dependencies=[Depends(require_ai_key)])
def summary(req: SummaryRequest):
    """Narasi ringkasan via Gemini; otomatis fallback ke template bila Gemini gagal atau mengarang angka."""
    return summarize([t.model_dump() for t in req.transactions], req.period_label, client_from_env())
