import os

from fastapi.testclient import TestClient
from app.main import app

os.environ.setdefault("JWT_SECRET_KEY", "test-secret-that-is-at-least-thirty-two-characters")

client = TestClient(app)


def test_ai_scientist_recommendation_endpoint():
    response = client.post(
        "/api/ai/scientist/recommendation",
        json={
            "context": {
                "mass_solar": 10.0,
                "spin": 0.3,
                "bh_type": "schwarzschild",
                "observer_rs": 40.0,
                "time_dilation": 0.94,
                "redshift_z": 0.06,
            }
        },
        headers={"host": "127.0.0.1"},
    )
    assert response.status_code == 200
    data = response.json()
    assert "recommendation" in data and isinstance(data["recommendation"], str)
    assert data["recommendation"].strip() != ""
    assert data["mode"] in {"fallback", "gemini", "gemini-2.0-flash", "gemini-1.5-flash", "gemini-pro"}
