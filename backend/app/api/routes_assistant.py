"""REST endpoints for the Talk-to-ScamSense AI Safety Assistant."""

from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.core.security import ValidationError
from app.database.session import get_db
from app.schemas.assistant import AssistantChatRequest, AssistantChatResponse, AssistantResetRequest
from app.services.assistant_service import handle_assistant_chat, reset_assistant_session

router = APIRouter(tags=["Safety Assistant"])


@router.post("/api/assistant/chat", response_model=AssistantChatResponse)
def chat_with_scamsense(
    payload: AssistantChatRequest,
    db: Session = Depends(get_db),
) -> AssistantChatResponse:
    try:
        return handle_assistant_chat(
            db=db,
            user_message=payload.message,
            language=payload.language,
            session_id=payload.session_id,
            analysis_id=payload.analysis_id,
        )
    except ValidationError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)) from exc


@router.post("/api/assistant/reset")
def reset_assistant(payload: AssistantResetRequest, db: Session = Depends(get_db)) -> dict:
    cleared = reset_assistant_session(db, payload.session_id)
    return {"reset": True, "session_existed": cleared, "session_id": payload.session_id}

