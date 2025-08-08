"""Ping schemas."""

from decimal import Decimal
from datetime import datetime
from pydantic import BaseModel

from app.models.ping import PingStatus


class PingCreate(BaseModel):
    """Ping creation schema."""
    lat: Decimal
    lon: Decimal
    note: str | None = None
    stake: Decimal


class PingResponse(BaseModel):
    """Ping response schema."""
    id: int
    creator_id: int
    lat: Decimal
    lon: Decimal
    note: str | None
    stake: Decimal
    status: PingStatus
    created_at: datetime

    class Config:
        from_attributes = True


class PingNearQuery(BaseModel):
    """Query parameters for nearby pings."""
    lat: Decimal
    lon: Decimal
    radius: Decimal = Decimal("10.0")  # Default 10km radius
