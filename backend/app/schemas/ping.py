"""Ping schemas."""

from datetime import datetime
from typing import Optional, Literal
from decimal import Decimal
from pydantic import BaseModel, Field, confloat, conint, condecimal

from app.models.ping import Visibility


class PingBase(BaseModel):
    """Base ping schema."""
    title: Optional[str] = None
    message: str = Field(min_length=1, max_length=500)
    lat: confloat(ge=-90, le=90)            # точка размещения маркера на карте (можно = from_lat)
    lon: confloat(ge=-180, le=180)
    radius_m: conint(ge=0) = 0
    visibility: Literal["public", "private"] = "public"
    expires_at: Optional[datetime] = None
    
    # Route fields (point A to point B)
    from_lat: Optional[confloat(ge=-90, le=90)] = None
    from_lon: Optional[confloat(ge=-180, le=180)] = None
    to_lat: Optional[confloat(ge=-90, le=90)] = None
    to_lon: Optional[confloat(ge=-180, le=180)] = None
    
    # Bid amount (price/reward)
    bid_amount: Optional[condecimal(max_digits=10, decimal_places=2)] = None
    
    # Human-readable addresses from geocoding
    from_address: Optional[str] = Field(default=None, max_length=255)
    to_address: Optional[str] = Field(default=None, max_length=255)


class PingCreate(PingBase):
    """Ping creation schema."""
    pass


class PingUpdate(BaseModel):
    """Ping update schema."""
    title: Optional[str] = None
    message: Optional[str] = Field(default=None, min_length=1, max_length=500)
    radius_m: Optional[conint(ge=0)] = None
    visibility: Optional[Literal["public", "private"]] = None
    expires_at: Optional[datetime] = None
    
    # Route fields (point A to point B)
    from_lat: Optional[confloat(ge=-90, le=90)] = None
    from_lon: Optional[confloat(ge=-180, le=180)] = None
    to_lat: Optional[confloat(ge=-90, le=90)] = None
    to_lon: Optional[confloat(ge=-180, le=180)] = None
    
    # Bid amount (price/reward)
    bid_amount: Optional[condecimal(max_digits=10, decimal_places=2)] = None
    
    # Human-readable addresses from geocoding
    from_address: Optional[str] = Field(default=None, max_length=255)
    to_address: Optional[str] = Field(default=None, max_length=255)


class PingOut(PingBase):
    """Ping output schema."""
    id: int
    user_id: int
    created_at: datetime

    class Config:
        from_attributes = True


class PingBboxQuery(BaseModel):
    """Query parameters for pings in bounding box."""
    min_lat: confloat(ge=-90, le=90)
    min_lon: confloat(ge=-180, le=180)
    max_lat: confloat(ge=-90, le=90)
    max_lon: confloat(ge=-180, le=180)
