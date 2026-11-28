from __future__ import annotations

from fastapi import FastAPI, HTTPException
from pydantic import BaseModel, Field

from ..config import MODEL_VERSION
from ..data_loader import load_fiku_data
from ..hpp.engine import compute_hpp_from_materials
from .predictor import IntentPredictor

app = FastAPI(title="Model Fiku AI", version=MODEL_VERSION)
predictor: IntentPredictor | None = None
_data = None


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
    text: str = Field(min_length=1, description="Teks/hasil STT dari pengguna")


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


@app.post("/predict")
def predict(req: PredictRequest):
    p = get_predictor()
    return p.predict(req.text)
