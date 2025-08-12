"""CRUD operations for Ping model."""

from datetime import datetime
from typing import List, Optional

from sqlalchemy.orm import Session

from app.models.ping import Ping, Visibility
from app.schemas.ping import PingCreate, PingUpdate


def create(db: Session, user_id: int, data: PingCreate) -> Ping:
    """Create a new ping."""
    obj = Ping(user_id=user_id, **data.model_dump())
    db.add(obj)
    db.commit()
    db.refresh(obj)
    return obj


def get_by_id(db: Session, ping_id: int) -> Optional[Ping]:
    """Get ping by ID."""
    return db.query(Ping).filter(Ping.id == ping_id).first()


def list_public_in_bbox(
    db: Session, min_lat: float, min_lon: float, max_lat: float, max_lon: float
) -> List[Ping]:
    """List public pings in bounding box."""
    query = db.query(Ping).filter(
        Ping.visibility == Visibility.public,
        Ping.lat.between(min_lat, max_lat),
        Ping.lon.between(min_lon, max_lon),
        (Ping.expires_at.is_(None) | (Ping.expires_at > datetime.utcnow()))
    ).order_by(Ping.created_at.desc())
    
    return query.limit(500).all()


def list_mine(db: Session, user_id: int) -> List[Ping]:
    """List user's pings."""
    return (
        db.query(Ping)
        .filter(Ping.user_id == user_id)
        .order_by(Ping.created_at.desc())
        .all()
    )


def update(db: Session, obj: Ping, data: PingUpdate) -> Ping:
    """Update ping."""
    for field, value in data.model_dump(exclude_unset=True).items():
        setattr(obj, field, value)
    
    db.add(obj)
    db.commit()
    db.refresh(obj)
    return obj


def delete(db: Session, obj: Ping) -> None:
    """Delete ping."""
    db.delete(obj)
    db.commit()
