"""Wallet schemas."""

from decimal import Decimal
from pydantic import BaseModel


class WalletResponse(BaseModel):
    """Wallet response schema."""
    user_id: int
    balance: Decimal

    class Config:
        from_attributes = True
