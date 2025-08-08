"""User model."""

from datetime import datetime

from sqlalchemy import Column, Integer, String, DateTime
from sqlalchemy.orm import relationship

from app.db.database import Base


class User(Base):
    """User model."""

    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    email = Column(String, unique=True, index=True, nullable=False)
    password_hash = Column(String, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)

    # Relationships
    wallet = relationship("Wallet", back_populates="user", uselist=False)
    pings = relationship("Ping", back_populates="creator")
    sent_transactions = relationship(
        "Transaction", foreign_keys="Transaction.from_user_id"
    )
    received_transactions = relationship(
        "Transaction", foreign_keys="Transaction.to_user_id"
    )
