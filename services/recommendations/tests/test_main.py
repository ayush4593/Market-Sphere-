from fastapi.testclient import TestClient
from app.main import app
client = TestClient(app)

def test_health():
    assert client.get("/health").json()["status"] == "ok"

def test_fallback_without_history():
    response = client.post("/recommendations", json={"limit": 2})
    assert response.status_code == 200
    assert len(response.json()) == 2
    assert "no browsing history" in response.json()[0]["reason"].lower()

def test_limit_validation():
    assert client.post("/recommendations", json={"limit": 100}).status_code == 422
