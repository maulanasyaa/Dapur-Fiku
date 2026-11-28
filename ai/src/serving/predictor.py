from __future__ import annotations

import json
from pathlib import Path

import joblib

from ..config import ARTIFACTS, INTENTS, MODEL_VERSION
from ..data_loader import FikuData, load_fiku_data
from ..hpp.engine import compute_hpp_from_materials
from ..menu_resolver import resolve_menu
from ..preprocess import normalize_text


class IntentPredictor:
    def __init__(self, artifacts_dir: Path = ARTIFACTS):
        self.artifacts_dir = artifacts_dir
        self.data: FikuData = load_fiku_data()
        self.model = None
        self.model_name = None
        self.model_type = "rule_fallback"
        self.labels = INTENTS
        self._load_best_model()

    def _load_best_model(self):
        summary_path = self.artifacts_dir / "training_summary.json"
        if summary_path.exists():
            summary = json.loads(summary_path.read_text(encoding="utf-8"))
            best = summary.get("best_model")
            if best:
                p = self.artifacts_dir / f"{best}.joblib"
                if p.exists():
                    self.model = joblib.load(p)
                    self.model_name = best
                    self.model_type = "sklearn"
                    return
        # fallback: any sklearn artifact
        for p in sorted(self.artifacts_dir.glob("*.joblib")):
            self.model = joblib.load(p)
            self.model_name = p.stem
            self.model_type = "sklearn"
            return

    def predict_intent(self, text: str) -> dict:
        if self.model is None:
            intent = self._rule_intent(text)
            return {"intent": intent, "confidence": 0.5, "model_name": "rule_fallback", "model_type": "rule"}
        norm = normalize_text(text)
        intent = str(self.model.predict([norm])[0])
        confidence = None
        if hasattr(self.model, "decision_function"):
            import numpy as np
            scores = self.model.decision_function([norm])[0]
            # softmax-ish for display only
            ex = np.exp(scores - np.max(scores))
            prob = ex / ex.sum()
            confidence = float(prob.max())
        elif hasattr(self.model, "predict_proba"):
            prob = self.model.predict_proba([norm])[0]
            confidence = float(prob.max())
        return {
            "intent": intent,
            "confidence": round(confidence, 4) if confidence is not None else None,
            "model_name": self.model_name,
            "model_type": self.model_type,
        }

    def _rule_intent(self, text: str) -> str:
        t = normalize_text(text)
        if any(k in t for k in ["hpp", "modal", "harga pokok", "biaya produksi"]):
            return "tanya_hpp"
        if any(k in t for k in ["resep", "bahan apa", "komposisi", "cara buat"]):
            return "tanya_resep"
        if any(k in t for k in ["beli", "belanja", "pembelian"]):
            return "catat_pembelian"
        if any(k in t for k in ["jual", "terjual", "pesanan", "penjualan"]):
            return "catat_penjualan"
        if any(k in t for k in ["riwayat", "transaksi", "laporan"]):
            return "tanya_riwayat"
        return "lain_lain"

    def predict(self, text: str) -> dict:
        intent_res = self.predict_intent(text)
        menu = resolve_menu(text, self.data)
        response = {
            "text": text,
            "normalized_text": normalize_text(text),
            "intent": intent_res["intent"],
            "confidence": intent_res["confidence"],
            "model_version": MODEL_VERSION,
            "model_name": intent_res["model_name"],
            "model_type": intent_res["model_type"],
            "menu": menu,
            "data_origin": "synthetic_training_data",
        }
        if intent_res["intent"] in {"tanya_hpp", "tanya_resep"} and menu:
            hpp = compute_hpp_from_materials(self.data, menu["menu_id"])
            if intent_res["intent"] == "tanya_hpp":
                response["hpp"] = {
                    "menu_id": hpp.menu_id,
                    "menu_name": hpp.menu_name,
                    "hpp_per_sales_unit_idr": hpp.hpp_per_sales_unit_idr,
                    "total_production_cost_batch_idr": hpp.total_production_cost_batch_idr,
                    "batch_yield_qty": hpp.batch_yield_qty,
                    "sales_unit": hpp.sales_unit,
                    "catalog_selling_price_idr": hpp.catalog_selling_price_idr,
                    "gross_profit_per_unit_idr": hpp.gross_profit_per_unit_idr,
                    "gross_margin_pct": hpp.gross_margin_pct,
                    "data_origin": hpp.data_origin,
                    "trace": hpp.trace,
                }
            if intent_res["intent"] == "tanya_resep":
                recipe = self.data.resep[self.data.resep["menu_id"] == menu["menu_id"]]
                response["recipe"] = {
                    "menu_id": menu["menu_id"],
                    "menu_name": menu["menu_name"],
                    "items": recipe[["material_id","material_name","quantity_per_batch","unit","cost_per_unit_idr","ingredient_cost_per_batch_idr"]].to_dict("records"),
                    "data_origin": "synthetic_from_dataset_dapur_fiku",
                }
        elif intent_res["intent"] in {"tanya_hpp", "tanya_resep"} and not menu:
            response["missing_fields"] = ["menu_name"]
            response["message"] = "Menu belum dikenali. Sebutkan nama menu, contoh: 'berapa hpp klappertart'."
        return response
