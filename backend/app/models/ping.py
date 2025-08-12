"""Ping model."""

from datetime import datetime
from enum import Enum

from sqlalchemy import Column, Integer, String, DateTime, ForeignKey, Float, Text, Enum as SQLEnum, Numeric
from sqlalchemy.orm import relationship

from app.db.database import Base


class Visibility(str, Enum):
    """Ping visibility enum."""
    public = "public"
    private = "private"


class Ping(Base):
    """Ping model."""

    __tablename__ = "pings"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    title = Column(String(120), nullable=True)
    message = Column(Text, nullable=False)
    lat = Column(Float, nullable=False)
    lon = Column(Float, nullable=False)
    radius_m = Column(Integer, nullable=False, default=0)
    visibility = Column(SQLEnum(Visibility), nullable=False, default=Visibility.public)
    created_at = Column(DateTime, nullable=False, default=datetime.utcnow)
    expires_at = Column(DateTime, nullable=True)
    
    # Route fields (point A to point B)
    from_lat = Column(Float, nullable=True)
    from_lon = Column(Float, nullable=True)
    to_lat = Column(Float, nullable=True)
    to_lon = Column(Float, nullable=True)
    
    # Bid amount (price/reward)
    bid_amount = Column(Numeric(10, 2), nullable=True)
    
    # Human-readable addresses from geocoding
    from_address = Column(String(255), nullable=True)
    to_address = Column(String(255), nullable=True)

    # Relationships
    user = relationship("User", back_populates="pings")
