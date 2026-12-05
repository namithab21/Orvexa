"""REST endpoints for text, screenshot image, and audio fraud analysis + history."""

from __future__ import annotations

import io
from typing import List, Optional

from fastapi import APIRouter, Depends, File, Form, HTTPException, Query, UploadFile, status
from PIL import Image
from sqlalchemy.orm import Session

from app.ai.pipeline import run_fraud_analysis
from app.ai.voice_service import inspect_and_transcribe_audio
from app.core.config import get_settings
from app.core.security import (
    ValidationError,
    validate_audio_upload,
    validate_image_upload,
    validate_language_code,
)
from app.database.session import get_db
from app.schemas.analysis import (
    AnalysisFeedbackRequest,
    AnalysisHistoryItem,
    AudioAnalysisResponse,
    FraudAnalysisResponse,
    ImageAnalysisResponse,
    TextAnalysisRequest,
)
from app.services.analysis_service import (
    delete_analysis_by_id,
    get_analysis_by_id,
    list_analysis_history,
    record_feedback,
    save_analysis_record,
)

router = APIRouter(tags=["Fraud Analysis"])


@router.post("/api/analyze/text", response_model=FraudAnalysisResponse)
def analyze_text(payload: TextAnalysisRequest, db: Session = Depends(get_db)) -> FraudAnalysisResponse:
    settings = get_settings()
    try:
        result = run_fraud_analysis(
            raw_text=payload.text,
            output_language=payload.output_language,
            input_mode="text",
            max_length=settings.max_text_length,
        )
    except ValidationError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)) from exc

    if payload.save_to_history:
        save_analysis_record(db, result)
    return result


@router.post("/api/analyze/image", response_model=ImageAnalysisResponse)
async def analyze_image(
    file: UploadFile = File(...),
    extracted_text: Optional[str] = Form(default=None),
    output_language: str = Form(default="en"),
    save_to_history: bool = Form(default=True),
    db: Session = Depends(get_db),
) -> ImageAnalysisResponse:
    settings = get_settings()
    try:
        lang = validate_language_code(output_language)
        raw_bytes = await file.read()
        img_format, dims = validate_image_upload(
            filename=file.filename,
            content_type=file.content_type,
            data=raw_bytes,
            max_bytes=settings.max_image_bytes,
        )
    except ValidationError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)) from exc

    ocr_source = "client_tesseract_or_user"
    text_to_analyze = (extracted_text or "").strip()

    # Optional server-side pytesseract fallback if client did not send OCR text
    if not text_to_analyze:
        try:
            import pytesseract  # type: ignore

            with Image.open(io.BytesIO(raw_bytes)) as img:
                text_to_analyze = (pytesseract.image_to_string(img) or "").strip()
            ocr_source = "server_pytesseract"
        except Exception:
            text_to_analyze = ""

    if not text_to_analyze:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=(
                "No readable text was extracted from the screenshot. "
                "Please ensure client OCR completed or enter the message text manually before analyzing."
            ),
        )

    try:
        analysis = run_fraud_analysis(
            raw_text=text_to_analyze,
            output_language=lang,  # type: ignore[arg-type]
            input_mode="image",
            max_length=settings.max_text_length,
        )
    except ValidationError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)) from exc

    if save_to_history:
        save_analysis_record(db, analysis)

    return ImageAnalysisResponse(
        **analysis.model_dump(),
        image_format=img_format,
        image_dimensions=[dims[0], dims[1]],
        ocr_source=ocr_source,
    )


@router.post("/api/analyze/audio", response_model=AudioAnalysisResponse)
async def analyze_audio(
    file: UploadFile = File(...),
    transcript: Optional[str] = Form(default=None),
    output_language: str = Form(default="en"),
    save_to_history: bool = Form(default=True),
    db: Session = Depends(get_db),
) -> AudioAnalysisResponse:
    settings = get_settings()
    try:
        lang = validate_language_code(output_language)
        raw_bytes = await file.read()
        audio_format = validate_audio_upload(
            filename=file.filename,
            content_type=file.content_type,
            data=raw_bytes,
            max_bytes=settings.max_audio_bytes,
        )
    except ValidationError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)) from exc

    inspection = inspect_and_transcribe_audio(
        data=raw_bytes,
        audio_format=audio_format,
        manual_or_browser_transcript=transcript,
    )

    if not inspection.transcription_available or not inspection.transcript:
        return AudioAnalysisResponse(
            transcription_available=False,
            transcription_provider=inspection.provider_name,
            audio_format=inspection.audio_format,
            audio_size_bytes=inspection.size_bytes,
            duration_seconds=inspection.duration_seconds,
            transcript="",
            message=inspection.notice,
            analysis=None,
        )

    try:
        analysis = run_fraud_analysis(
            raw_text=inspection.transcript,
            output_language=lang,  # type: ignore[arg-type]
            input_mode="audio",
            max_length=settings.max_text_length,
        )
    except ValidationError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)) from exc

    if save_to_history:
        save_analysis_record(db, analysis)

    return AudioAnalysisResponse(
        transcription_available=True,
        transcription_provider=inspection.provider_name,
        audio_format=inspection.audio_format,
        audio_size_bytes=inspection.size_bytes,
        duration_seconds=inspection.duration_seconds,
        transcript=inspection.transcript,
        message=inspection.notice,
        analysis=analysis,
    )


@router.get("/api/analysis/history", response_model=List[AnalysisHistoryItem])
def get_history(
    limit: int = Query(default=25, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
    db: Session = Depends(get_db),
) -> List[AnalysisHistoryItem]:
    return list_analysis_history(db, limit=limit, offset=offset)


@router.get("/api/analysis/{analysis_id}", response_model=FraudAnalysisResponse)
def get_analysis_detail(analysis_id: str, db: Session = Depends(get_db)) -> FraudAnalysisResponse:
    result = get_analysis_by_id(db, analysis_id)
    if not result:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Analysis record not found.")
    return result


@router.delete("/api/analysis/{analysis_id}")
def delete_analysis(analysis_id: str, db: Session = Depends(get_db)) -> dict:
    deleted = delete_analysis_by_id(db, analysis_id)
    if not deleted:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Analysis record not found.")
    return {"deleted": True, "analysis_id": analysis_id}


@router.post("/api/analysis/{analysis_id}/feedback", response_model=AnalysisHistoryItem)
def submit_feedback(
    analysis_id: str,
    payload: AnalysisFeedbackRequest,
    db: Session = Depends(get_db),
) -> AnalysisHistoryItem:
    updated = record_feedback(db, analysis_id=analysis_id, feedback=payload.feedback, note=payload.note)
    if not updated:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Analysis record not found.")
    return updated

