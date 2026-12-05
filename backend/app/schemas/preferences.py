"""Pydantic schemas for preferences, health, languages, and dashboard metrics."""

from __future__ import annotations

from datetime import datetime
from typing import Dict, List, Literal
from pydantic import BaseModel, Field

from app.schemas.analysis import AnalysisHistoryItem, LanguageCode


class PreferencesRequest(BaseModel):
    preferred_language: LanguageCode = "en"
    voice_enabled: bool = True
    theme: Literal["dark", "light"] = "dark"


class PreferencesResponse(BaseModel):
    preferred_language: LanguageCode
    voice_enabled: bool
    theme: Literal["dark", "light"]
    updated_at: datetime


class LanguageOption(BaseModel):
    code: LanguageCode
    name: str
    native_name: str
    speech_lang: str
    tts_supported: bool


class HealthResponse(BaseModel):
    status: str
    app_name: str
    version: str
    database_connected: bool
    ollama_enabled: bool
    ollama_available: bool
    ml_classifier_enabled: bool
    kb_version: str


class DashboardStatsResponse(BaseModel):
    total_analyses: int
    high_or_critical_count: int
    suspicious_count: int
    low_risk_count: int
    average_risk_score: float
    category_distribution: List[Dict[str, object]]
    risk_distribution: List[Dict[str, object]]
    language_distribution: List[Dict[str, object]]
    recent_analyses: List[AnalysisHistoryItem]

