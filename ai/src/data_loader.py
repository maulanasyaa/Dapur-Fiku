from __future__ import annotations

import io
import zipfile
from dataclasses import dataclass

import pandas as pd

from .config import DATASET_ZIP


def _parse_idr(value) -> float:
    if pd.isna(value):
        return 0.0
    if isinstance(value, (int, float)):
        return float(value)
    s = str(value).strip()
    if not s:
        return 0.0
    # Indonesian format: 1.234,56
    s = s.replace(".", "").replace(",", ".")
    return float(s)


def _read_csv(z: zipfile.ZipFile, name: str) -> pd.DataFrame:
    with z.open(name) as f:
        return pd.read_csv(io.BytesIO(f.read()))


@dataclass
class FikuData:
    menu: pd.DataFrame
    bahan: pd.DataFrame
    resep: pd.DataFrame
    hpp: pd.DataFrame
    pelanggan: pd.DataFrame


def load_fiku_data(zip_path=DATASET_ZIP) -> FikuData:
    with zipfile.ZipFile(zip_path) as z:
        menu = _read_csv(z, "Master_Menu.csv")
        bahan = _read_csv(z, "Master_Bahan.csv")
        resep = _read_csv(z, "Resep_Detail.csv")
        hpp = _read_csv(z, "HPP_Menu.csv")
        pelanggan = _read_csv(z, "Master_Pelanggan.csv")

    for col in ["purchase_price_idr", "cost_per_stock_unit_idr"]:
        bahan[col] = bahan[col].map(_parse_idr)
    bahan["conversion_to_stock_unit"] = pd.to_numeric(bahan["conversion_to_stock_unit"], errors="coerce").fillna(1)

    for col in ["cost_per_unit_idr", "ingredient_cost_per_batch_idr"]:
        resep[col] = resep[col].map(_parse_idr)
    resep["quantity_per_batch"] = pd.to_numeric(resep["quantity_per_batch"], errors="coerce").fillna(0)

    hpp_numeric = [
        "catalog_selling_price_idr", "ingredient_cost_batch_idr", "waste_allowance_pct",
        "waste_allowance_idr", "ingredient_cost_after_waste_idr", "packaging_cost_per_unit_idr",
        "packaging_cost_batch_idr", "labor_cost_batch_idr", "utility_cost_batch_idr",
        "total_production_cost_batch_idr", "hpp_per_sales_unit_idr",
        "gross_profit_per_unit_before_other_expenses_idr", "gross_margin_pct", "food_cost_pct",
    ]
    for col in hpp_numeric:
        hpp[col] = hpp[col].map(_parse_idr)
    hpp["batch_yield_qty"] = pd.to_numeric(hpp["batch_yield_qty"], errors="coerce").fillna(0)

    menu["catalog_selling_price_idr"] = menu["catalog_selling_price_idr"].map(_parse_idr)
    menu["batch_yield_qty"] = pd.to_numeric(menu["batch_yield_qty"], errors="coerce").fillna(0)

    return FikuData(menu=menu, bahan=bahan, resep=resep, hpp=hpp, pelanggan=pelanggan)
