"""Ping tests."""

import pytest
from fastapi.testclient import TestClient


def get_auth_headers(client: TestClient, test_user):
    """Helper to get authentication headers."""
    # Register and login user
    client.post("/api/v1/auth/register", json=test_user)
    response = client.post("/api/v1/auth/login", json=test_user)
    token = response.json()["access_token"]
    return {"Authorization": f"Bearer {token}"}


def test_create_ping(client: TestClient, test_user):
    """Test creating a ping."""
    headers = get_auth_headers(client, test_user)
    
    ping_data = {
        "lat": 40.7128,
        "lon": -74.0060,
        "note": "Need help with moving",
        "stake": 25.50
    }
    
    response = client.post("/api/v1/pings", json=ping_data, headers=headers)
    assert response.status_code == 200
    data = response.json()
    assert float(data["lat"]) == ping_data["lat"]
    assert float(data["lon"]) == ping_data["lon"]
    assert data["note"] == ping_data["note"]
    assert float(data["stake"]) == ping_data["stake"]
    assert data["status"] == "OPEN"


def test_get_nearby_pings(client: TestClient, test_user):
    """Test getting nearby pings."""
    headers = get_auth_headers(client, test_user)
    
    # Create a ping first
    ping_data = {
        "lat": 40.7128,
        "lon": -74.0060,
        "note": "Test ping",
        "stake": 10.00
    }
    client.post("/api/v1/pings", json=ping_data, headers=headers)
    
    # Get nearby pings
    response = client.get("/api/v1/pings/near?lat=40.7128&lon=-74.0060&radius=10")
    assert response.status_code == 200
    data = response.json()
    assert isinstance(data, list)
    assert len(data) >= 1


def test_create_ping_unauthorized(client: TestClient):
    """Test creating ping without authentication."""
    ping_data = {
        "lat": 40.7128,
        "lon": -74.0060,
        "note": "Test ping",
        "stake": 10.00
    }
    
    response = client.post("/api/v1/pings", json=ping_data)
    assert response.status_code == 403  # No authorization header


def test_get_wallet(client: TestClient, test_user):
    """Test getting user wallet."""
    headers = get_auth_headers(client, test_user)
    
    response = client.get("/api/v1/wallet/me", headers=headers)
    assert response.status_code == 200
    data = response.json()
    assert "balance" in data
    assert data["balance"] == "100.00"  # Demo balance
