"""Pydantic schemas for the Talk-to-ScamSense interactive safety assistant."""

from __future__ import annotations

from datetime import datetime
from typing import List, Literal, Optional
from pydantic import BaseModel, Field

from app.schemas.analysis import LanguageCode


class AssistantChatRequest(BaseModel):
    message: str = Field(..., min_length=1, max_length=3000)
    session_id: Optional[str] = Field(default=None, max_length=64)
    analysis_id: Optional[str] = Field(default=None, max_length=64)
    language: LanguageCode = Field(default="en")


class AssistantMessage(BaseModel):
    role: Literal["user", "assistant"]
    content: str
    timestamp: datetime
    workflow: Optional[str] = None


class AssistantChatResponse(BaseModel):
    session_id: str
    language: LanguageCode
    detected_scenario: str
    is_emergency: bool
    reply: str
    voice_script: str
    immediate_steps: List[str]
    quick_suggestions: List[str]
    helpline_number: str = "1930"
    portal_url: str = "https://cybercrime.gov.in"
    history: List[AssistantMessage]


class AssistantResetRequest(BaseModel):
    session_id: str = Field(..., min_length=1, max_length=64)

