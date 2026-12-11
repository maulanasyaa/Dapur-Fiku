"""Uji autentikasi antar-service (header X-AI-Service-Key)."""
from fastapi.testclient import TestClient

from src.serving import api as api_module
from src.serving.api import app

client = TestClient(app)


def test_open_when_no_key_configured():
    # Default: AI_SERVICE_KEY None -> endpoint tetap terbuka.
    api_module.AI_SERVICE_KEY = None
    r = client.post("/extract", json={"text": "beli ayam 2 kg 50 ribu"})
    assert r.status_code == 200


def test_requires_key_when_configured():
    api_module.AI_SERVICE_KEY = "rahasia123"
    try:
        # Tanpa header -> 401
        r = client.post("/extract", json={"text": "beli ayam 2 kg 50 ribu"})
        assert r.status_code == 401

        # Header salah -> 401
        r = client.post(
            "/extract",
            json={"text": "beli ayam 2 kg 50 ribu"},
            headers={"X-AI-Service-Key": "salah"},
        )
        assert r.status_code == 401

        # Header benar -> 200
        r = client.post(
            "/extract",
            json={"text": "beli ayam 2 kg 50 ribu"},
            headers={"X-AI-Service-Key": "rahasia123"},
        )
        assert r.status_code == 200
    finally:
        api_module.AI_SERVICE_KEY = None


def test_predict_limits_text_to_500():
    r = client.post("/predict", json={"text": "a" * 501})
    assert r.status_code == 422
