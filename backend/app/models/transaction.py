"""Transaction model."""

from datetime import datetime
from enum import Enum

from sqlalchemy import Column, Integer, ForeignKey, Numeric, DateTime, Enum as SQLEnum
from sqlalchemy.orm import relationship

from app.db.database import Base


class TransactionStatus(str, Enum):
    """Transaction status enum."""
    PENDING = "PENDING"
    SETTLED = "SETTLED"


class Transaction(Base):
    """Transaction model - placeholder for Stage 1."""

    __tablename__ = "transactions"

    id = Column(Integer, primary_key=True, index=True)
    from_user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    to_user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    # ping_id = Column(Integer, ForeignKey("pings.id"), nullable=False)  # Disabled for now
    amount = Column(Numeric(10, 2), nullable=False)
    status = Column(SQLEnum(TransactionStatus), default=TransactionStatus.PENDING)
    created_at = Column(DateTime, default=datetime.utcnow)

    # Relationships - removed ping relationship as it's not needed for current Ping model
