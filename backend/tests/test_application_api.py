"""Integration coverage for identity and owner-scoped simulations."""
import os
os.environ.setdefault("DATABASE_URL", "sqlite:///./test_aether.db")
os.environ.setdefault("JWT_SECRET_KEY", "test-secret-that-is-at-least-thirty-two-characters")
from fastapi.testclient import TestClient
from app.db import Base, engine
from app.main import app

Base.metadata.drop_all(engine)
Base.metadata.create_all(engine)
client = TestClient(app)

def test_signup_login_and_simulation_ownership():
    response = client.post("/api/auth/signup", json={"email": "scientist@example.com", "display_name": "Scientist", "password": "correct-horse-battery-staple"})
    assert response.status_code == 201
    tokens = response.json()
    headers = {"Authorization": f"Bearer {tokens['access_token']}"}
    created = client.post("/api/simulations", headers=headers, json={"name": "Kerr trial", "parameters": {"mass": 10, "spin": 0.7}})
    assert created.status_code == 201
    listed = client.get("/api/simulations", headers=headers)
    assert listed.status_code == 200 and listed.json()["total"] == 1
    assert client.get("/api/simulations").status_code == 401
    refreshed = client.post("/api/auth/refresh", json={"refresh_token": tokens["refresh_token"]})
    assert refreshed.status_code == 200
