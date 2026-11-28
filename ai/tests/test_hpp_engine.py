from src.data_loader import load_fiku_data
from src.hpp.engine import compute_hpp_from_materials


def test_hpp_uses_material_calculation():
    data = load_fiku_data()
    res = compute_hpp_from_materials(data, "M001")
    assert res.menu_id == "M001"
    assert res.batch_yield_qty == 10
    expected = round(res.ingredient_cost_after_waste_idr + res.packaging_cost_batch_idr + res.labor_cost_batch_idr + res.utility_cost_batch_idr, 2)
    assert res.total_production_cost_batch_idr == expected
    assert res.trace[-1]["type"] == "hpp_per_unit"


def test_all_menu_hpp_computable():
    data = load_fiku_data()
    for menu_id in data.menu["menu_id"].tolist():
        res = compute_hpp_from_materials(data, menu_id)
        assert res.hpp_per_sales_unit_idr > 0
