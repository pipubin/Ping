"""API client for backend communication."""

import json
from typing import Dict, Optional, Any

import requests
from kivy.storage.jsonstore import JsonStore

from app.config import API_BASE_URL, STORAGE_TOKEN_KEY, STORAGE_REFRESH_TOKEN_KEY


class APIClient:
    """API client for backend communication."""
    
    def __init__(self):
        self.base_url = API_BASE_URL
        self.storage = JsonStore("ping_storage.json")
        
    def _get_headers(self) -> Dict[str, str]:
        """Get request headers with auth token if available."""
        headers = {"Content-Type": "application/json"}
        
        if self.storage.exists(STORAGE_TOKEN_KEY):
            token = self.storage.get(STORAGE_TOKEN_KEY)["value"]
            headers["Authorization"] = f"Bearer {token}"
            
        return headers
    
    def _make_request(self, method: str, endpoint: str, **kwargs) -> Optional[Dict[str, Any]]:
        """Make HTTP request to backend."""
        url = f"{self.base_url}{endpoint}"
        headers = self._get_headers()
        
        try:
            response = requests.request(method, url, headers=headers, **kwargs)
            
            if response.status_code == 200:
                return response.json()
            else:
                print(f"API Error: {response.status_code} - {response.text}")
                return None
                
        except requests.exceptions.RequestException as e:
            print(f"Request failed: {e}")
            return None
    
    def register(self, email: str, password: str) -> bool:
        """Register a new user."""
        data = {"email": email, "password": password}
        result = self._make_request("POST", "/api/v1/auth/register", json=data)
        return result is not None
    
    def login(self, email: str, password: str) -> bool:
        """Login user and store tokens."""
        data = {"email": email, "password": password}
        result = self._make_request("POST", "/api/v1/auth/login", json=data)
        
        if result:
            self.storage.put(STORAGE_TOKEN_KEY, value=result["access_token"])
            self.storage.put(STORAGE_REFRESH_TOKEN_KEY, value=result["refresh_token"])
            return True
        
        return False
    
    def logout(self):
        """Logout user by clearing stored tokens."""
        if self.storage.exists(STORAGE_TOKEN_KEY):
            self.storage.delete(STORAGE_TOKEN_KEY)
        if self.storage.exists(STORAGE_REFRESH_TOKEN_KEY):
            self.storage.delete(STORAGE_REFRESH_TOKEN_KEY)
    
    def get_wallet(self) -> Optional[Dict[str, Any]]:
        """Get user's wallet information."""
        return self._make_request("GET", "/api/v1/wallet/me")
    
    def create_ping(self, lat: float, lon: float, note: str, stake: float) -> Optional[Dict[str, Any]]:
        """Create a new ping."""
        data = {
            "lat": lat,
            "lon": lon,
            "note": note,
            "stake": stake
        }
        return self._make_request("POST", "/api/v1/pings", json=data)
    
    def get_nearby_pings(self, lat: float, lon: float, radius: float = 10.0) -> Optional[list]:
        """Get nearby pings."""
        params = {"lat": lat, "lon": lon, "radius": radius}
        return self._make_request("GET", "/api/v1/pings/near", params=params)
    
    def is_authenticated(self) -> bool:
        """Check if user is authenticated."""
        return self.storage.exists(STORAGE_TOKEN_KEY)
