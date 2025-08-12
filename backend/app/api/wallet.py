"""Wallet endpoints."""

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.api.dependencies import get_current_user
from app.db.database import get_db
from app.models.user import User
from app.models.wallet import Wallet
from app.schemas.wallet import WalletResponse

router = APIRouter()


@router.get("/me", response_model=WalletResponse)
def get_my_wallet(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Get current user's wallet."""
    wallet = db.query(Wallet).filter(Wallet.user_id == current_user.id).first()
    
    if not wallet:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Wallet not found"
        )
    
    return wallet


@router.get("/{telegram_user_id}", response_model=WalletResponse)
def get_wallet_by_telegram_id(
    telegram_user_id: int,
    db: Session = Depends(get_db)
):
    """Get wallet by Telegram user ID."""
    user = db.query(User).filter(User.telegram_user_id == telegram_user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    wallet = db.query(Wallet).filter(Wallet.user_id == user.id).first()
    if not wallet:
        # Create wallet if it doesn't exist
        wallet = Wallet(user_id=user.id, balance=100)
        db.add(wallet)
        db.commit()
        db.refresh(wallet)
    
    return wallet
