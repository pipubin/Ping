"""Ping endpoints."""

from typing import List

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from app.api.dependencies import get_current_user
from app.crud import ping as crud_ping
from app.db.database import get_db
from app.models.user import User
from app.schemas.ping import PingCreate, PingUpdate, PingOut

router = APIRouter()


@router.post("", response_model=PingOut)
def create_ping(
    data: PingCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Create a new ping."""
    return crud_ping.create(db, user_id=current_user.id, data=data)


@router.get("/mine", response_model=List[PingOut])
def my_pings(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Get current user's pings."""
    return crud_ping.list_mine(db, user_id=current_user.id)


@router.get("", response_model=List[PingOut])
def pings_in_bbox(
    min_lat: float = Query(..., description="Minimum latitude"),
    min_lon: float = Query(..., description="Minimum longitude"),
    max_lat: float = Query(..., description="Maximum latitude"),
    max_lon: float = Query(..., description="Maximum longitude"),
    db: Session = Depends(get_db)
):
    """Get public pings in bounding box."""
    return crud_ping.list_public_in_bbox(db, min_lat, min_lon, max_lat, max_lon)


@router.put("/{ping_id}", response_model=PingOut)
def update_ping(
    ping_id: int,
    data: PingUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Update a ping."""
    obj = crud_ping.get_by_id(db, ping_id)
    if not obj or obj.user_id != current_user.id:
        raise HTTPException(status_code=404, detail="Ping not found")
    
    return crud_ping.update(db, obj, data)


@router.delete("/{ping_id}", status_code=204)
def delete_ping(
    ping_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Delete a ping."""
    obj = crud_ping.get_by_id(db, ping_id)
    if not obj or obj.user_id != current_user.id:
        raise HTTPException(status_code=404, detail="Ping not found")
    
    crud_ping.delete(db, obj)


# Telegram-specific endpoints
from pydantic import BaseModel

class TelegramPingCreate(BaseModel):
    """Schema for creating ping from Telegram."""
    from_address: str
    to_address: str
    from_lat: float = 0
    from_lng: float = 0
    to_lat: float = 0
    to_lng: float = 0
    bid_amount: int = 0
    message: str = ""
    telegram_user_id: int
    telegram_username: str = ""
    telegram_first_name: str = ""


@router.post("/telegram", response_model=PingOut)
def create_ping_from_telegram(
    data: TelegramPingCreate,
    db: Session = Depends(get_db)
):
    """Create a ping from Telegram bot."""
    # Find or create user based on Telegram data
    user = db.query(User).filter(User.telegram_user_id == data.telegram_user_id).first()
    
    if not user:
        # Create new user for Telegram
        user = User(
            email=f"telegram_{data.telegram_user_id}@ping.app",
            telegram_user_id=data.telegram_user_id,
            telegram_username=data.telegram_username,
            telegram_first_name=data.telegram_first_name,
            hashed_password="telegram_user"  # Telegram users don't need password
        )
        db.add(user)
        db.flush()
        
        # Create wallet for new user
        from app.models.wallet import Wallet
        wallet = Wallet(user_id=user.id, balance=100)  # Start with 100 coins
        db.add(wallet)
    
    # Create ping data
    ping_data = PingCreate(
        from_address=data.from_address,
        to_address=data.to_address,
        from_lat=data.from_lat,
        from_lng=data.from_lng,
        to_lat=data.to_lat,
        to_lng=data.to_lng,
        bid_amount=data.bid_amount,
        message=data.message
    )
    
    # Create ping
    ping = crud_ping.create(db, user_id=user.id, data=ping_data)
    db.commit()
    
    return ping


@router.get("/user/{telegram_user_id}", response_model=List[PingOut])
def get_user_pings_by_telegram_id(
    telegram_user_id: int,
    db: Session = Depends(get_db)
):
    """Get pings for Telegram user."""
    user = db.query(User).filter(User.telegram_user_id == telegram_user_id).first()
    if not user:
        return []
    
    return crud_ping.list_mine(db, user_id=user.id)
