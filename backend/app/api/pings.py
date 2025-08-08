"""Ping endpoints."""

from decimal import Decimal
from typing import List

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from sqlalchemy import func

from app.api.dependencies import get_current_user
from app.db.database import get_db
from app.models.user import User
from app.models.ping import Ping, PingStatus
from app.schemas.ping import PingCreate, PingResponse

router = APIRouter()


@router.post("", response_model=PingResponse)
def create_ping(
    ping_data: PingCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Create a new ping."""
    db_ping = Ping(
        creator_id=current_user.id,
        lat=ping_data.lat,
        lon=ping_data.lon,
        note=ping_data.note,
        stake=ping_data.stake
    )
    db.add(db_ping)
    db.commit()
    db.refresh(db_ping)
    
    return db_ping


@router.get("/near", response_model=List[PingResponse])
def get_nearby_pings(
    lat: Decimal = Query(..., description="Latitude"),
    lon: Decimal = Query(..., description="Longitude"),
    radius: Decimal = Query(Decimal("10.0"), description="Radius in kilometers"),
    db: Session = Depends(get_db)
):
    """Get pings near a location."""
    # Simple mock data for Stage 1 - in production, use proper geo queries
    # For now, return all open pings (will implement proper distance calculation later)
    pings = db.query(Ping).filter(
        Ping.status == PingStatus.OPEN
    ).limit(10).all()
    
    return pings
