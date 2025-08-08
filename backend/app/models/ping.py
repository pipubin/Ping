"""Ping model."""

from datetime import datetime
from enum import Enum

from sqlalchemy import Column, Integer, String, DateTime, ForeignKey, Numeric, Enum as SQLEnum
from sqlalchemy.orm import relationship

from app.db.database import Base


class PingStatus(str, Enum):
    """Ping status enum."""
    OPEN = "OPEN"
    ACCEPTED = "ACCEPTED"
    CANCELLED = "CANCELLED"


class Ping(Base):
    """Ping model."""

    __tablename__ = "pings"

    id = Column(Integer, primary_key=True, index=True)
    creator_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    lat = Column(Numeric(10, 7), nullable=False)  # Latitude
    lon = Column(Numeric(10, 7), nullable=False)  # Longitude
    note = Column(String, nullable=True)
    stake = Column(Numeric(10, 2), nullable=False)
    status = Column(SQLEnum(PingStatus), default=PingStatus.OPEN)
    created_at = Column(DateTime, default=datetime.utcnow)

    # Relationships
    creator = relationship("User", back_populates="pings")
    transactions = relationship("Transaction", back_populates="ping")
