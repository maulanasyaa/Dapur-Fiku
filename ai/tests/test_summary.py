import json
from datetime import date

import httpx
import pytest
from fastapi.testclient import TestClient

from src.genai.gemini import GeminiClient
from src.genai.summary import compute_facts, render_facts, summarize, template_summary, unverified_numbers
from src.serving.api import app

TXS = [
    {"transaction_type": "penjualan", "item_name": "Nastar", "quantity": 2, "unit": "jar", "price_idr": 200000, "date": date(2026, 10, 1)},
    {"transaction_type": "penjualan", "item_name": "nastar", "quantity": 1, "unit": "jar", "price_idr": 100000, "date": date(2026, 10, 3)},
    {"transaction_type": "penjualan", "item_name": "klappertart", "quantity": 5, "unit": "cup", "price_idr": 85000, "date": date(2026, 10, 2)},
    {"transaction_type": "penjualan", "item_name": "bluder", "quantity": 3, "unit": "pcs", "price_idr": None, "date": date(2026, 10, 2)},
    {"transaction_type": "pembelian", "item_name": "gula pasir", "quantity": 2, "unit": "kg", "price_idr": 39000, "date": date(2026, 10, 1)},
    {"transaction_type": "pengeluaran", "item_name": "listrik", "quantity": None, "unit": None, "price_idr": 150000, "date": date(2026, 10, 5)},
]


def _client(handler) -> GeminiClient:
    return GeminiClient("test-key", "gemini-test", transport=httpx.MockTransport(handler))


def _ok(text: str, **extra):
    def handler(request: httpx.Request) -> httpx.Response:
        return httpx.Response(200, json={"candidates": [{"content": {"parts": [{"text": text}]}, "finishReason": "STOP"}], **extra})
    return handler


def test_compute_facts_totals_and_top_items():
    f = compute_facts(TXS, "Oktober 2026")
    assert f["total_penjualan_idr"] == 385000
    assert f["total_pembelian_idr"] == 39000
    assert f["total_pengeluaran_idr"] == 150000
    assert f["selisih_idr"] == 385000 - 39000 - 150000
    assert f["transaksi_tanpa_harga"] == 1
    assert f["jumlah_transaksi"] == {"penjualan": 4, "pembelian": 1, "pengeluaran": 1}
    top = f["produk_terlaris"][0]
    assert (top["item_name"], top["total_idr"], top["quantity"], top["unit"]) == ("nastar", 300000, 3, "jar")
    assert f["biaya_terbesar"][0]["item_name"] == "listrik"
    assert f["period"] == {"label": "Oktober 2026", "start": "2026-10-01", "end": "2026-10-05"}


def test_quantity_not_summed_across_different_units():
    txs = [
        {"transaction_type": "penjualan", "item_name": "nastar", "quantity": 1, "unit": "jar", "price_idr": 100000},
        {"transaction_type": "penjualan", "item_name": "nastar", "quantity": 4, "unit": "pcs", "price_idr": 20000},
    ]
    top = compute_facts(txs)["produk_terlaris"][0]
    assert top["quantity"] is None and top["unit"] is None


def test_template_only_uses_numbers_from_facts():
    for txs in (TXS, TXS[:1], [TXS[5]]):
        facts = compute_facts(txs)
        assert unverified_numbers(template_summary(facts), render_facts(facts)) == []


def test_negative_balance_is_explained():
    facts = compute_facts([TXS[5]])
    assert "-Rp150.000" in template_summary(facts)


def test_no_api_key_uses_template():
    r = summarize(TXS)
    assert r["source"] == "template"
    assert r["fallback_reason"] == "no_api_key"
    assert "Rp385.000" in r["summary"]


def test_gemini_success_and_request_shape():
    seen = {}

    def handler(request: httpx.Request) -> httpx.Response:
        seen["url"] = str(request.url)
        seen["key"] = request.headers.get("x-goog-api-key")
        seen["body"] = json.loads(request.content)
        return _ok("Bu, penjualan Rp385.000 dari 4 transaksi, nastar teratas Rp300.000.")(request)

    r = summarize(TXS, "Oktober 2026", _client(handler))
    assert r["source"] == "gemini" and r["fallback_reason"] is None and r["model"] == "gemini-test"
    assert seen["url"].endswith("/models/gemini-test:generateContent")
    assert seen["key"] == "test-key"
    assert "systemInstruction" in seen["body"]
    assert seen["body"]["contents"][-1]["parts"][0]["text"].startswith("FAKTA:")
    assert "Rp385.000" in seen["body"]["contents"][-1]["parts"][0]["text"]


def test_thought_parts_are_ignored():
    def handler(request):
        return httpx.Response(200, json={"candidates": [{"finishReason": "STOP", "content": {"parts": [
            {"text": "hitung 999999", "thought": True}, {"text": "Bu, penjualan Rp385.000."}]}}]})
    r = summarize(TXS, client=_client(handler))
    assert r["source"] == "gemini" and r["summary"] == "Bu, penjualan Rp385.000."


def test_invented_number_is_rejected():
    r = summarize(TXS, client=_client(_ok("Bu, penjualan naik 20% menjadi Rp400.000.")))
    assert r["source"] == "template"
    assert r["fallback_reason"] == "unverified_numbers"
    assert r["llm_output"].startswith("Bu, penjualan naik")


def _raise(exc):
    def handler(request):
        raise exc
    return handler


@pytest.mark.parametrize("handler,reason", [
    (lambda req: httpx.Response(429, json={"error": {"status": "RESOURCE_EXHAUSTED"}}), "quota_exceeded"),
    (lambda req: httpx.Response(500, text="boom"), "api_error"),
    (lambda req: httpx.Response(400, json={"error": {"status": "INVALID_ARGUMENT"}}), "api_error"),
    (lambda req: httpx.Response(200, text="not json"), "api_error"),
    (lambda req: httpx.Response(200, json={"candidates": []}), "empty_response"),
    (lambda req: httpx.Response(200, json={"promptFeedback": {"blockReason": "SAFETY"}}), "blocked"),
    (lambda req: httpx.Response(200, json={"candidates": [{"finishReason": "MAX_TOKENS", "content": {"parts": [{"text": "Bu, penj"}]}}]}), "incomplete_response"),
    (_raise(httpx.ReadTimeout("slow")), "timeout"),
    (_raise(httpx.ConnectError("offline")), "api_error"),
])
def test_gemini_failures_fall_back_to_template(handler, reason):
    r = summarize(TXS, client=_client(handler))
    assert r["source"] == "template"
    assert r["fallback_reason"] == reason
    assert r["summary"].startswith("Ringkasan")


def test_gemini_worst_case_wait_is_below_backend_timeout():
    # Backend (ai.service.ts) memutus /summary setelah 10 detik; sisakan ruang untuk fallback.
    t = GeminiClient("k").timeout
    assert t.connect + t.read <= 8.0
    assert t.write <= 8.0 and t.pool <= 8.0


def test_slow_gemini_falls_back_within_deadline():
    import time

    def slow(request):
        raise httpx.ReadTimeout("slow")

    start = time.monotonic()
    r = summarize(TXS, client=_client(slow))
    assert r["fallback_reason"] == "timeout"
    assert time.monotonic() - start < 1.0


api = TestClient(app)


def test_summary_endpoint_without_key(monkeypatch):
    monkeypatch.delenv("GEMINI_API_KEY", raising=False)
    payload = {"period_label": "Oktober 2026", "transactions": [
        {"transaction_type": "penjualan", "item_name": "nastar", "quantity": 2, "unit": "jar", "price_idr": 200000, "date": "2026-10-01"},
        {"transaction_type": "pengeluaran", "item_name": "listrik", "price_idr": 150000},
    ]}
    r = api.post("/summary", json=payload)
    assert r.status_code == 200, r.text
    body = r.json()
    assert body["source"] == "template" and body["fallback_reason"] == "no_api_key"
    assert body["facts"]["selisih_idr"] == 50000


@pytest.mark.parametrize("payload", [
    {"transactions": []},
    {},
    {"transactions": [{"transaction_type": "hutang", "price_idr": 1000}]},
    {"transactions": [{"transaction_type": "penjualan", "price_idr": -5}]},
    {"transactions": [{"transaction_type": "penjualan", "date": "kemarin"}]},
])
def test_summary_endpoint_rejects_invalid_input(payload):
    assert api.post("/summary", json=payload).status_code == 422
