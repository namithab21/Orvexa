"""SQLAlchemy ORM models for ScamSense AI persistence."""

from __future__ import annotations

from datetime import datetime, timezone
from uuid import uuid4

from sqlalchemy import Boolean, DateTime, Index, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column

from app.database.session import Base


def _utcnow() -> datetime:
    return datetime.now(timezone.utc)


class AnalysisRecord(Base):
    """Stores privacy-minimized analysis history and structured findings."""

    __tablename__ = "analysis_records"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=lambda: str(uuid4()))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow, index=True)
    input_mode: Mapped[str] = mapped_column(String(16), default="text")
    message_preview: Mapped[str] = mapped_column(String(240), default="")
    content_hash: Mapped[str] = mapped_column(String(64), index=True)

    detected_language: Mapped[str] = mapped_column(String(32), index=True)
    output_language: Mapped[str] = mapped_column(String(16), default="en")

    fraud_category: Mapped[str] = mapped_column(String(64), index=True)
    fraud_category_label: Mapped[str] = mapped_column(String(128))
    risk_level: Mapped[str] = mapped_column(String(32), index=True)
    risk_score: Mapped[int] = mapped_column(Integer, default=0)
    classification_status: Mapped[str] = mapped_column(String(48), default="suspicious")

    manipulation_count: Mapped[int] = mapped_column(Integer, default=0)
    manipulation_tactics_json: Mapped[str] = mapped_column(Text, default="[]")
    result_payload_json: Mapped[str] = mapped_column(Text, default="{}")

    user_feedback: Mapped[str | None] = mapped_column(String(32), nullable=True)
    feedback_note: Mapped[str | None] = mapped_column(String(300), nullable=True)

    __table_args__ = (
        Index("ix_analysis_created_risk", "created_at", "risk_level"),
        Index("ix_analysis_category_lang", "fraud_category", "detected_language"),
    )


class UserPreference(Base):
    """Stores user language, voice, and UI theme preferences."""

    __tablename__ = "user_preferences"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, default=1)
    preferred_language: Mapped[str] = mapped_column(String(16), default="en")
    voice_enabled: Mapped[bool] = mapped_column(Boolean, default=True)
    theme: Mapped[str] = mapped_column(String(16), default="dark")
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow, onupdate=_utcnow)


class AssistantSession(Base):
    """Stores contextual Talk-to-ScamSense assistant conversations."""

    __tablename__ = "assistant_sessions"

    session_id: Mapped[str] = mapped_column(String(36), primary_key=True, default=lambda: str(uuid4()))
    analysis_id: Mapped[str | None] = mapped_column(String(36), nullable=True, index=True)
    preferred_language: Mapped[str] = mapped_column(String(16), default="en")
    detected_scenario: Mapped[str] = mapped_column(String(64), default="general_inquiry")
    messages_json: Mapped[str] = mapped_column(Text, default="[]")
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow, onupdate=_utcnow)

