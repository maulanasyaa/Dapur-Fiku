import pytest
from fastapi.testclient import TestClient

from src.extraction.dataset import build_dataset, int_to_words
from src.extraction.evaluate import field_metrics
from src.extraction.extractor import infer_per_item_types, merge_price_fragments
from src.extraction.parse import parse_number, spans_to_fields, spans_to_items, tokenize
from src.serving.api import app

client = TestClient(app)


def test_infer_per_item_types():
    items = [
        {"item_name": "ayam", "quantity": 2, "unit": "kg", "price_idr": 50000},
        {"item_name": "nastar", "quantity": 2, "unit": "jar", "price_idr": 100000},
    ]
    infer_per_item_types("beli ayam 2 kg 50 ribu dan jual nastar 2 jar 100 ribu", items)
    assert items[0]["transaction_type"] == "pembelian"
    assert items[1]["transaction_type"] == "penjualan"


def test_merge_price_fragments():
    # "per kilonya Rp50.000" melekat ke ayam, harga satuan -> total.
    items = merge_price_fragments([
        {"item_name": "ayam", "quantity": 5, "unit": "kg", "price_idr": None},
        {"item_name": "per kilonya", "quantity": None, "unit": None, "price_idr": 50000},
        {"item_name": "minyak", "quantity": 2, "unit": "liter", "price_idr": None},
        {"item_name": "per liternya itu", "quantity": None, "unit": None, "price_idr": 10000},
    ])
    assert len(items) == 2
    assert items[0] == {"item_name": "ayam", "quantity": 5, "unit": "kg", "price_idr": 250000}
    assert items[1] == {"item_name": "minyak", "quantity": 2, "unit": "liter", "price_idr": 20000}


def test_merge_price_fragments_no_buildup():
    # Tanpa fragmen harga, item polos tidak berubah.
    items = merge_price_fragments([
        {"item_name": "ayam", "quantity": 5, "unit": "kg", "price_idr": 100000},
        {"item_name": "minyak", "quantity": 2, "unit": "liter", "price_idr": 50000},
    ])
    assert items == [
        {"item_name": "ayam", "quantity": 5, "unit": "kg", "price_idr": 100000},
        {"item_name": "minyak", "quantity": 2, "unit": "liter", "price_idr": 50000},
    ]


@pytest.mark.parametrize("text,expected", [
    ("31 ribu", 31000),
    ("rp31.400", 31400),
    ("30rb", 30000),
    ("25k", 25000),
    ("dua puluh lima ribu", 25000),
    ("seratus dua puluh ribu", 120000),
    ("seribu lima ratus", 1500),
    ("16,5 ribu", 16500),
    ("1,5 juta", 1500000),
    ("setengah", 0.5),
])
def test_parse_number(text, expected):
    assert parse_number(tokenize(text)) == expected


@pytest.mark.parametrize("n", [7, 12, 45, 118, 999, 25000, 31400, 1250000])
def test_int_to_words_roundtrip(n):
    assert parse_number(tokenize(int_to_words(n))) == n


def test_dataset_labels_parse_back_to_gold():
    for r in build_dataset():
        got = spans_to_fields(r["tokens"], r["tags"])
        assert {**got, "transaction_type": r["gold"]["transaction_type"]} == r["gold"], r["text"]


def test_dataset_split_has_no_record_leakage():
    rows = build_dataset()
    by_split = {s: {r["record_id"] for r in rows if r["split"] == s} for s in ("train", "val", "test")}
    assert not by_split["train"] & by_split["test"]
    assert not by_split["val"] & by_split["test"]
    assert not by_split["train"] & by_split["val"]


def test_field_metrics_counts_hallucination_as_false_positive():
    gold = [{"transaction_type": "pembelian", "item_name": "gula", "quantity": 2, "unit": None, "price_idr": None}]
    pred = [{"transaction_type": "pembelian", "item_name": "gula", "quantity": 2, "unit": "kg", "price_idr": None}]
    m = field_metrics(gold, pred)
    assert m["per_field"]["unit"]["precision"] == 0.0
    assert m["exact_match"] == 0.0


def _extract(text):
    r = client.post("/extract", json={"text": text})
    assert r.status_code == 200, r.text
    return r.json()


def test_extract_complete_purchase():
    body = _extract("Beli gula pasir 2 kg harga Rp30.000")
    assert body["transaction_type"] == "pembelian"
    assert body["item_name"] == "gula pasir"
    assert body["quantity"] == 2
    assert body["unit"] == "kg"
    assert body["price_idr"] == 30000
    assert body["missing_fields"] == []


def test_extract_incomplete_does_not_invent_values():
    # Kasus dari rencana pengujian: "beli gula dua" tanpa satuan & harga.
    body = _extract("beli gula dua")
    assert body["quantity"] == 2
    assert body["unit"] is None
    assert body["price_idr"] is None
    assert {"unit", "price_idr"} <= set(body["missing_fields"])


def test_extract_expense():
    body = _extract("bayar listrik 150 ribu")
    assert body["transaction_type"] == "pengeluaran"
    assert body["price_idr"] == 150000
    assert body["quantity"] is None


def test_extract_sale_with_customer():
    body = _extract("bu ika pesan nastar 2 jar")
    assert body["transaction_type"] == "penjualan"
    assert body["item_name"] == "nastar"
    assert body["quantity"] == 2
    assert body["unit"] == "jar"
    assert body["price_idr"] is None


def test_extract_non_transaction_text_is_not_classified():
    body = _extract("halo selamat pagi")
    assert body["transaction_type"] is None
    assert body["type_confidence"] is None
    assert len(body["missing_fields"]) == 5


@pytest.mark.parametrize("payload", [{"text": ""}, {"text": "   "}, {}, {"text": "a" * 501}])
def test_extract_rejects_invalid_input(payload):
    assert client.post("/extract", json=payload).status_code == 422


def test_spans_to_items_splits_on_repeated_label():
    toks = tokenize("beli 2 kg gula dan 1 kg telur 28 ribu")
    tags = ["O", "B-QTY", "B-UNIT", "B-ITEM", "O", "B-QTY", "B-UNIT", "B-ITEM", "B-PRICE", "I-PRICE"]
    assert spans_to_items(toks, tags) == [
        {"item_name": "gula", "quantity": 2, "unit": "kg", "price_idr": None},
        {"item_name": "telur", "quantity": 1, "unit": "kg", "price_idr": 28000},
    ]


def test_extract_multiple_items_in_one_sentence():
    body = _extract("jual nastar 2 jar sama bluder 3 pcs")
    assert body["transaction_type"] == "penjualan"
    assert [(i["item_name"], i["quantity"], i["unit"]) for i in body["items"]] == [
        ("nastar", 2, "jar"), ("bluder", 3, "pcs"),
    ]
    # Field level atas tetap barang pertama (kompatibel).
    assert body["item_name"] == "nastar"
    assert body["items"][1]["missing_fields"] == ["price_idr"]


def test_extract_single_item_has_one_entry_in_items():
    body = _extract("Beli gula pasir 2 kg harga Rp30.000")
    assert len(body["items"]) == 1
    assert body["items"][0]["missing_fields"] == []
