from fastapi.testclient import TestClient
from src.serving.api import app

client = TestClient(app)


def test_health():
    r = client.get("/health")
    assert r.status_code == 200
    body = r.json()
    assert body["status"] == "ok"


def test_predict_hpp():
    r = client.post("/predict", json={"text": "berapa hpp klappertart"})
    assert r.status_code == 200
    body = r.json()
    assert body["intent"] == "tanya_hpp"
    assert body["menu"]["menu_id"] == "M001"
    assert "hpp" in body
    assert body["hpp"]["trace"]
