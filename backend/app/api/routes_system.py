"""REST endpoints for health, supported languages, user preferences, examples, and dashboard stats."""

from __future__ import annotations

from datetime import datetime, timezone
from typing import List

from fastapi import APIRouter, Depends
from sqlalchemy import text
from sqlalchemy.orm import Session

from app.ai.llm_provider import OllamaProvider
from app.core.config import get_settings
from app.database.session import get_db
from app.knowledge_base.loader import load_knowledge_base
from app.models.db_models import UserPreference
from app.schemas.preferences import (
    DashboardStatsResponse,
    HealthResponse,
    LanguageOption,
    PreferencesRequest,
    PreferencesResponse,
)
from app.services.dashboard_service import get_dashboard_stats

router = APIRouter(tags=["System & Preferences"])


@router.get("/api/health", response_model=HealthResponse)
def health_check(db: Session = Depends(get_db)) -> HealthResponse:
    settings = get_settings()
    kb = load_knowledge_base()
    db_ok = False
    try:
        db.execute(text("SELECT 1"))
        db_ok = True
    except Exception:
        db_ok = False

    ollama = OllamaProvider()
    return HealthResponse(
        status="ok" if db_ok else "degraded",
        app_name=settings.app_name,
        version="1.0.0",
        database_connected=db_ok,
        ollama_enabled=ollama.is_enabled(),
        ollama_available=ollama.check_available(),
        ml_classifier_enabled=settings.enable_ml_classifier,
        kb_version=kb.get("version", "1.0.0"),
    )


@router.get("/api/languages", response_model=List[LanguageOption])
def get_languages() -> List[LanguageOption]:
    kb = load_knowledge_base()
    return [LanguageOption.model_validate(item) for item in kb.get("languages", [])]


@router.get("/api/examples")
def get_example_messages() -> dict:
    kb = load_knowledge_base()
    return {"examples": kb.get("example_messages", [])}


@router.get("/api/preferences", response_model=PreferencesResponse)
def get_preferences(db: Session = Depends(get_db)) -> PreferencesResponse:
    pref = db.get(UserPreference, 1)
    if not pref:
        pref = UserPreference(
            id=1,
            preferred_language="en",
            voice_enabled=True,
            theme="dark",
            updated_at=datetime.now(timezone.utc),
        )
        db.add(pref)
        db.commit()
        db.refresh(pref)
    return PreferencesResponse(
        preferred_language=pref.preferred_language,  # type: ignore[arg-type]
        voice_enabled=pref.voice_enabled,
        theme=pref.theme,  # type: ignore[arg-type]
        updated_at=pref.updated_at,
    )


@router.post("/api/preferences", response_model=PreferencesResponse)
def update_preferences(payload: PreferencesRequest, db: Session = Depends(get_db)) -> PreferencesResponse:
    pref = db.get(UserPreference, 1)
    now = datetime.now(timezone.utc)
    if not pref:
        pref = UserPreference(
            id=1,
            preferred_language=payload.preferred_language,
            voice_enabled=payload.voice_enabled,
            theme=payload.theme,
            updated_at=now,
        )
        db.add(pref)
    else:
        pref.preferred_language = payload.preferred_language
        pref.voice_enabled = payload.voice_enabled
        pref.theme = payload.theme
        pref.updated_at = now
    db.commit()
    db.refresh(pref)
    return PreferencesResponse(
        preferred_language=pref.preferred_language,  # type: ignore[arg-type]
        voice_enabled=pref.voice_enabled,
        theme=pref.theme,  # type: ignore[arg-type]
        updated_at=pref.updated_at,
    )


@router.get("/api/dashboard/stats", response_model=DashboardStatsResponse)
def dashboard_stats(db: Session = Depends(get_db)) -> DashboardStatsResponse:
    return get_dashboard_stats(db)

