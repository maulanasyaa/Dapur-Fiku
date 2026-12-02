from __future__ import annotations

from dataclasses import asdict, dataclass

from ..data_loader import FikuData


@dataclass
class HppBreakdown:
    menu_id: str
    menu_name: str
    batch_yield_qty: int
    sales_unit: str
    ingredient_cost_batch_idr: float
    waste_allowance_pct: float
    waste_allowance_idr: float
    ingredient_cost_after_waste_idr: float
    packaging_cost_per_unit_idr: float
    packaging_cost_batch_idr: float
    labor_cost_batch_idr: float
    utility_cost_batch_idr: float
    total_production_cost_batch_idr: float
    hpp_per_sales_unit_idr: float
    catalog_selling_price_idr: float
    gross_profit_per_unit_idr: float
    gross_margin_pct: float
    data_origin: str
    trace: list[dict]

    def to_dict(self):
        return asdict(self)


def compute_hpp_from_materials(data: FikuData, menu_id: str) -> HppBreakdown:
    menu_rows = data.menu[data.menu["menu_id"] == menu_id]
    if menu_rows.empty:
        raise KeyError(f"menu_id tidak ditemukan: {menu_id}")
    menu = menu_rows.iloc[0]

    hpp_rows = data.hpp[data.hpp["menu_id"] == menu_id]
    if hpp_rows.empty:
        raise KeyError(f"HPP menu tidak ditemukan: {menu_id}")
    hpp = hpp_rows.iloc[0]

    recipe = data.resep[data.resep["menu_id"] == menu_id].copy()
    if recipe.empty:
        raise KeyError(f"Resep tidak ditemukan: {menu_id}")

    trace = []
    ingredient_total = 0.0
    for _, r in recipe.iterrows():
        qty = float(r["quantity_per_batch"])
        cost_unit = float(r["cost_per_unit_idr"])
        calc_amount = round(qty * cost_unit, 2)
        csv_amount = round(float(r["ingredient_cost_per_batch_idr"]), 2)
        # Use deterministic calc from material unit cost; keep csv amount for audit
        amount = calc_amount
        ingredient_total += amount
        trace.append({
            "type": "ingredient",
            "material_id": r["material_id"],
            "material_name": r["material_name"],
            "qty": qty,
            "unit": r["unit"],
            "cost_per_unit_idr": cost_unit,
            "amount_idr": amount,
            "csv_amount_idr": csv_amount,
            "calc": f"{qty:g} {r['unit']} x Rp{cost_unit:,.2f} = Rp{amount:,.2f}",
        })

    ingredient_total = round(ingredient_total, 2)
    waste_pct = float(hpp["waste_allowance_pct"])
    waste_idr = round(ingredient_total * waste_pct, 2)
    after_waste = round(ingredient_total + waste_idr, 2)
    packaging_unit = float(hpp["packaging_cost_per_unit_idr"])
    packaging_batch = round(packaging_unit * int(menu["batch_yield_qty"]), 2)
    labor = float(hpp["labor_cost_batch_idr"])
    utility = float(hpp["utility_cost_batch_idr"])
    total = round(after_waste + packaging_batch + labor + utility, 2)
    yield_qty = int(menu["batch_yield_qty"])
    hpp_per_unit = round(total / yield_qty, 2) if yield_qty else 0.0
    selling = float(menu["catalog_selling_price_idr"])
    profit = round(selling - hpp_per_unit, 2)
    margin = round(profit / selling, 4) if selling else 0.0

    trace.extend([
        {"type": "waste", "pct": waste_pct, "amount_idr": waste_idr, "calc": f"Rp{ingredient_total:,.2f} x {waste_pct:.0%} = Rp{waste_idr:,.2f}"},
        {"type": "packaging", "amount_idr": packaging_batch, "calc": f"Rp{packaging_unit:,.2f} x {yield_qty} = Rp{packaging_batch:,.2f}"},
        {"type": "labor", "amount_idr": labor, "calc": f"Biaya tenaga kerja batch = Rp{labor:,.2f}"},
        {"type": "utility", "amount_idr": utility, "calc": f"Biaya utilitas batch = Rp{utility:,.2f}"},
        {"type": "total", "amount_idr": total, "calc": f"Total batch = Rp{total:,.2f}"},
        {"type": "hpp_per_unit", "amount_idr": hpp_per_unit, "calc": f"Rp{total:,.2f} / {yield_qty} {menu['sales_unit']} = Rp{hpp_per_unit:,.2f}"},
    ])

    return HppBreakdown(
        menu_id=menu_id,
        menu_name=str(menu["menu_name"]),
        batch_yield_qty=yield_qty,
        sales_unit=str(menu["sales_unit"]),
        ingredient_cost_batch_idr=ingredient_total,
        waste_allowance_pct=waste_pct,
        waste_allowance_idr=waste_idr,
        ingredient_cost_after_waste_idr=after_waste,
        packaging_cost_per_unit_idr=packaging_unit,
        packaging_cost_batch_idr=packaging_batch,
        labor_cost_batch_idr=labor,
        utility_cost_batch_idr=utility,
        total_production_cost_batch_idr=total,
        hpp_per_sales_unit_idr=hpp_per_unit,
        catalog_selling_price_idr=selling,
        gross_profit_per_unit_idr=profit,
        gross_margin_pct=margin,
        data_origin="synthetic_from_dataset_dapur_fiku",
        trace=trace,
    )
