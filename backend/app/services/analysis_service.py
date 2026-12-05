"""Service layer for running analyses and managing privacy-minimized history."""

from __future__ import annotations

import json
from typing import List, Optional

from sqlalchemy import desc, select
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.security import content_sha256, redact_sensitive_tokens
from app.models.db_models import AnalysisRecord
from app.schemas.analysis import AnalysisHistoryItem, FraudAnalysisResponse


def save_analysis_record(db: Session, result: FraudAnalysisResponse) -> AnalysisRecord:
    """Persist privacy-minimized analysis metadata and structured findings in SQLite."""
    settings = get_settings()
    redacted_preview = redact_sensitive_tokens(result.original_text, max_len=220)

    # Privacy safeguard: store redacted text inside stored payload unless explicitly opted in
    stored_payload = result.model_dump(mode="json")
    if not settings.store_raw_message_text:
        stored_payload["original_text"] = redacted_preview

    detected_tactics = [
        {"id": m.id, "name": m.name, "localized_name": m.localized_name, "evidence": m.evidence}
        for m in result.manipulation_strategies
        if m.detected
    ]

    record = AnalysisRecord(
        id=result.analysis_id,
        created_at=result.created_at,
        input_mode=result.input_mode,
        message_preview=redacted_preview,
        content_hash=content_sha256(result.original_text),
        detected_language=result.detected_language.primary_code,
        output_language=result.output_language,
        fraud_category=result.fraud_category,
        fraud_category_label=result.fraud_category_label,
        risk_level=result.risk_level,
        risk_score=result.risk_score,
        classification_status=result.classification_status,
        manipulation_count=len(detected_tactics),
        manipulation_tactics_json=json.dumps(detected_tactics, ensure_ascii=False),
        result_payload_json=json.dumps(stored_payload, ensure_ascii=False),
    )
    db.add(record)
    db.commit()
    db.refresh(record)
    return record


def list_analysis_history(db: Session, limit: int = 25, offset: int = 0) -> List[AnalysisHistoryItem]:
    """Fetch recent analysis history items ordered newest first."""
    stmt = (
        select(AnalysisRecord)
        .order_by(desc(AnalysisRecord.created_at))
        .offset(max(0, offset))
        .limit(min(100, max(1, limit)))
    )
    rows = db.scalars(stmt).all()
    return [_record_to_history_item(row) for row in rows]


def get_analysis_by_id(db: Session, analysis_id: str) -> Optional[FraudAnalysisResponse]:
    """Retrieve a full structured analysis payload by ID."""
    row = db.get(AnalysisRecord, analysis_id)
    if not row:
        return None
    payload = json.loads(row.result_payload_json)
    return FraudAnalysisResponse.model_validate(payload)


def delete_analysis_by_id(db: Session, analysis_id: str) -> bool:
    """Delete an analysis record permanently."""
    row = db.get(AnalysisRecord, analysis_id)
    if not row:
        return False
    db.delete(row)
    db.commit()
    return True


def record_feedback(db: Session, analysis_id: str, feedback: str, note: Optional[str] = None) -> Optional[AnalysisHistoryItem]:
    """Attach user feedback to a saved analysis record."""
    row = db.get(AnalysisRecord, analysis_id)
    if not row:
        return None
    row.user_feedback = feedback
    row.feedback_note = redact_sensitive_tokens(note, max_len=280) if note else None
    db.commit()
    db.refresh(row)
    return _record_to_history_item(row)


def _record_to_history_item(row: AnalysisRecord) -> AnalysisHistoryItem:
    return AnalysisHistoryItem(
        analysis_id=row.id,
        created_at=row.created_at,
        input_mode=row.input_mode,
        message_preview=row.message_preview,
        detected_language=row.detected_language,
        output_language=row.output_language,
        fraud_category=row.fraud_category,
        fraud_category_label=row.fraud_category_label,
        risk_level=row.risk_level,  # type: ignore[arg-type]
        risk_score=row.risk_score,
        classification_status=row.classification_status,
        manipulation_count=row.manipulation_count,
        user_feedback=row.user_feedback,
    )

