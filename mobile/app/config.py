"""Mobile app configuration."""

import os

# Backend API configuration
API_BASE_URL = os.getenv("API_BASE_URL", "http://localhost:8000")

# Storage keys
STORAGE_TOKEN_KEY = "access_token"
STORAGE_REFRESH_TOKEN_KEY = "refresh_token"

# Map configuration
DEFAULT_LAT = 40.7128  # New York City
DEFAULT_LON = -74.0060
DEFAULT_ZOOM = 13
