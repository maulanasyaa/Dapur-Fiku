from __future__ import annotations

import json
import re
from pathlib import Path

import joblib

from ..config import ARTIFACTS, INTENTS, MODEL_VERSION
from ..data_loader import FikuData, load_fiku_data
from ..hpp.engine import compute_hpp_from_materials
from ..menu_resolver import resolve_menu
from ..preprocess import normalize_text

TX_INTENTS = {"catat_pembelian", "catat_penjualan"}
QTY_UNIT_RE = re.compile(r"\b(\d{1,5})\s*(pcs|pc|cup|jar|box|bungkus|porsi|kg|gram|gr|g|liter|ltr|l|ml|butir|buah|biji)\b")
PRICE_RE = re.compile(r"\b(?:rp|rupiah)?\s*(\d+(?:[\.,]\d+)*)\s*(rb|ribu|k)?\b")


def _parse_price(text: str):
    t = normalize_text(text)
    # pick number near harga/total/rp keywords, else None
    m = re.search(r"(?:harga|total|rupiah|rp)\s*(\d+(?:[\.,]\d+)*)(?:\s*(rb|ribu|k))?", t)
    if not m:
        return None
    num = float(m.group(1).replace(".", "").replace(",", "."))
    suf = m.group(2)
    if suf:
        num *= 1000
    if num < 100:  # likely qty not price
        return None
    return int(num)


def _extract_qty_unit(text: str, default_unit: str | None = None):
    t = normalize_text(text)
    m = QTY_UNIT_RE.search(t)
    if m:
        return int(m.group(1)), m.group(2)
    # fallback: number before menu-like words, avoid years/prices
    m2 = re.search(r"\b(\d{1,4})\b", t)
    if m2:
        n = int(m2.group(1))
        if 0 < n < 1000:
            return n, default_unit
    return None, default_unit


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
        if any(k in t for k in ["beli", "belanja", "pembelian", "kulak"]):
            return "catat_pembelian"
        if any(k in t for k in ["jual", "terjual", "pesanan", "penjualan", "pesan", "order", "minta", "kirim", "ambil"]):
            return "catat_penjualan"
        if any(k in t for k in ["riwayat", "transaksi", "laporan"]):
            return "tanya_riwayat"
        return "lain_lain"

    def _extract_draft(self, text: str, intent: str, menu: dict | None) -> dict:
        t = normalize_text(text)
        default_unit = menu.get("sales_unit") if menu else None
        qty, unit = _extract_qty_unit(t, default_unit)
        price = _parse_price(t)
        draft = {
            "type": "purchase" if intent == "catat_pembelian" else "sale",
            "item_name": menu.get("menu_name") if menu else None,
            "menu_id": menu.get("menu_id") if menu else None,
            "qty": qty,
            "unit": unit,
            "total_price": price,
            "currency": "IDR" if price is not None else None,
        }
        missing = []
        for f in ["item_name", "qty", "unit", "total_price"]:
            if draft.get(f) in (None, "", 0):
                missing.append(f)
        questions = []
        if "item_name" in missing:
            questions.append("Menu/barangnya apa?")
        if "qty" in missing:
            questions.append("Jumlahnya berapa?")
        if "unit" in missing:
            questions.append("Satuannya apa (pcs/jar/cup/box)?")
        if "total_price" in missing:
            questions.append("Total harganya berapa? (kalau belum ada, boleh isi nanti)")
        draft["missing_fields"] = missing
        draft["requires_clarification"] = len(missing) > 0
        draft["questions"] = questions
        # Never compute money: only echo parsed price from text
        draft["data_origin"] = "extracted_from_user_text"
        return draft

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

        if intent_res["intent"] in TX_INTENTS:
            response["draft"] = self._extract_draft(text, intent_res["intent"], menu)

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
