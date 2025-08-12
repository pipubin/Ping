"""Authentication tests."""

import pytest
from fastapi.testclient import TestClient


def test_health_check(client: TestClient):
    """Test health check endpoint."""
    response = client.get("/api/v1/health")
    assert response.status_code == 200
    assert response.json() == {"status": "healthy", "version": "0.1.0"}


def test_register_user(client: TestClient, test_user):
    """Test user registration."""
    response = client.post("/api/v1/auth/register", json=test_user)
    assert response.status_code == 200
    data = response.json()
    assert data["email"] == test_user["email"]
    assert "id" in data


def test_register_duplicate_user(client: TestClient, test_user):
    """Test registering duplicate user."""
    # Register first user
    client.post("/api/v1/auth/register", json=test_user)
    
    # Try to register same user again
    response = client.post("/api/v1/auth/register", json=test_user)
    assert response.status_code == 400
    assert "Email already registered" in response.json()["detail"]


def test_login_user(client: TestClient, test_user):
    """Test user login."""
    # Register user first
    client.post("/api/v1/auth/register", json=test_user)
    
    # Login
    response = client.post("/api/v1/auth/login", json=test_user)
    assert response.status_code == 200
    data = response.json()
    assert "access_token" in data
    assert "refresh_token" in data
    assert data["token_type"] == "bearer"


def test_login_invalid_credentials(client: TestClient):
    """Test login with invalid credentials."""
    response = client.post("/api/v1/auth/login", json={
        "email": "nonexistent@example.com",
        "password": "wrongpassword"
    })
    assert response.status_code == 401
    assert "Incorrect email or password" in response.json()["detail"]
