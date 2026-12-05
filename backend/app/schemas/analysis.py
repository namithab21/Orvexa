"""Pydantic schemas for fraud analysis requests, responses, and history."""

from __future__ import annotations

from datetime import datetime
from typing import Dict, List, Literal, Optional
from pydantic import BaseModel, Field


RiskLevel = Literal["LOW", "SUSPICIOUS", "HIGH RISK", "CRITICAL"]
ClassificationStatus = Literal["low_risk", "suspicious", "likely_fraudulent", "requires_verification"]
LanguageCode = Literal["en", "kn", "hi"]


class TextAnalysisRequest(BaseModel):
    text: str = Field(..., min_length=1, max_length=10000, description="Suspicious message or transcript text")
    output_language: LanguageCode = Field(default="en", description="Preferred output language (en, kn, hi)")
    save_to_history: bool = Field(default=True, description="Whether to persist privacy-minimized summary")


class LanguageDetectionResult(BaseModel):
    primary_code: str
    primary_name: str
    is_mixed: bool
    detected_languages: List[str]
    scripts_detected: List[str]
    confidence: float


class ManipulationStrategyResult(BaseModel):
    id: str
    name: str
    localized_name: str
    detected: bool
    evidence: List[str]
    explanation: str
    why_dangerous: str


class RiskFactor(BaseModel):
    factor: str
    points: int
    detail: str


class LocalizedSafetyContent(BaseModel):
    language: LanguageCode
    category_label: str
    risk_headline: str
    explanation: str
    voice_script: str
    immediate_actions: List[str]
    avoid_actions: List[str]
    reporting_guidance: str
    tactics_localized: Dict[str, Dict[str, str]] = Field(default_factory=dict)


class ConfidenceAndLimitations(BaseModel):
    confidence_level: Literal["low", "moderate", "high"]
    confidence_score: float
    note: str
    limitations: List[str]
    requires_independent_verification: bool


class FraudAnalysisResponse(BaseModel):
    analysis_id: str
    created_at: datetime
    input_mode: Literal["text", "image", "audio"]
    original_text: str
    detected_language: LanguageDetectionResult
    output_language: LanguageCode

    fraud_category: str
    fraud_category_label: str
    secondary_categories: List[str] = Field(default_factory=list)

    risk_level: RiskLevel
    risk_score: int = Field(..., ge=0, le=100)
    classification_status: ClassificationStatus
    risk_factors: List[RiskFactor]

    manipulation_strategies: List[ManipulationStrategyResult]
    evidence_excerpts: List[str]

    explanation: str
    immediate_actions: List[str]
    avoid_actions: List[str]
    reporting_guidance: str
    voice_script: str

    localized_content: Dict[str, LocalizedSafetyContent]
    confidence_and_limitations: ConfidenceAndLimitations
    ai_provider_used: str
    kb_version: str


class ImageAnalysisResponse(FraudAnalysisResponse):
    image_format: str
    image_dimensions: List[int]
    ocr_source: str


class AudioAnalysisResponse(BaseModel):
    transcription_available: bool
    transcription_provider: str
    audio_format: str
    audio_size_bytes: int
    duration_seconds: Optional[float] = None
    transcript: str = ""
    message: str
    analysis: Optional[FraudAnalysisResponse] = None


class AnalysisHistoryItem(BaseModel):
    analysis_id: str
    created_at: datetime
    input_mode: str
    message_preview: str
    detected_language: str
    output_language: str
    fraud_category: str
    fraud_category_label: str
    risk_level: RiskLevel
    risk_score: int
    classification_status: str
    manipulation_count: int
    user_feedback: Optional[str] = None


class AnalysisFeedbackRequest(BaseModel):
    feedback: Literal["helpful", "false_positive", "false_negative"]
    note: Optional[str] = Field(default=None, max_length=300)

