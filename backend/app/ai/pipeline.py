"""Main Fraud Intelligence Pipeline orchestrating Modules 1 through 5."""

from __future__ import annotations

from datetime import datetime, timezone
from typing import Literal
from uuid import uuid4

from app.ai.fraud_classifier import classify_fraud
from app.ai.language_detector import detect_language
from app.ai.llm_provider import OllamaProvider
from app.ai.manipulation_detector import detect_manipulation_strategies
from app.ai.response_generator import build_localized_responses
from app.ai.risk_engine import assess_risk
from app.core.security import validate_language_code, validate_text_input
from app.knowledge_base.loader import load_knowledge_base
from app.schemas.analysis import FraudAnalysisResponse, LanguageCode


def run_fraud_analysis(
    raw_text: str,
    output_language: LanguageCode = "en",
    input_mode: Literal["text", "image", "audio"] = "text",
    max_length: int = 10000,
) -> FraudAnalysisResponse:
    """Execute the complete modular fraud intelligence pipeline on untrusted user input."""
    text = validate_text_input(raw_text, max_length=max_length)
    lang = validate_language_code(output_language)
    kb = load_knowledge_base()

    # Module 1: Language Identification (preserves original text)
    detected_lang = detect_language(text)

    # Module 3: Psychological Manipulation Detection (runs before classifier so classifier can fuse tactic signals)
    manipulations = detect_manipulation_strategies(text, output_language=lang)

    # Module 2: Fraud Classification across 12 categories
    classification = classify_fraud(text, manipulations=manipulations, output_language=lang)

    # Module 4: Explainable Risk Assessment
    risk = assess_risk(text, classification=classification, manipulations=manipulations)

    # Module 5 & Section 6: Localized Multilingual Explanations
    localized_content = build_localized_responses(
        classification=classification,
        manipulations=manipulations,
        risk=risk,
    )

    selected_local = localized_content[lang]
    ai_provider_used = "deterministic-multilingual-nlp"

    # Optional Ollama enrichment (never breaks offline flow, strict prompt-injection isolation)
    ollama = OllamaProvider()
    if ollama.is_enabled() and ollama.check_available():
        enriched = ollama.generate_safe_explanation(
            text,
            system_context=(
                f"You are ScamSense AI. Category: {classification.primary_category_label}. "
                f"Risk: {risk.risk_level}. Explain clearly in {lang} why this may be risky."
            ),
        )
        if enriched:
            ai_provider_used = f"deterministic+ollama:{ollama.settings.ollama_model}"
            selected_local.explanation = f"{selected_local.explanation} {enriched}"

    return FraudAnalysisResponse(
        analysis_id=str(uuid4()),
        created_at=datetime.now(timezone.utc),
        input_mode=input_mode,
        original_text=text,
        detected_language=detected_lang,
        output_language=lang,
        fraud_category=classification.primary_category,
        fraud_category_label=selected_local.category_label,
        secondary_categories=classification.secondary_categories,
        risk_level=risk.risk_level,
        risk_score=risk.risk_score,
        classification_status=risk.classification_status,
        risk_factors=risk.risk_factors,
        manipulation_strategies=manipulations,
        evidence_excerpts=classification.evidence_excerpts,
        explanation=selected_local.explanation,
        immediate_actions=selected_local.immediate_actions,
        avoid_actions=selected_local.avoid_actions,
        reporting_guidance=selected_local.reporting_guidance,
        voice_script=selected_local.voice_script,
        localized_content=localized_content,
        confidence_and_limitations=risk.confidence_and_limitations,
        ai_provider_used=ai_provider_used,
        kb_version=kb.get("version", "1.0.0"),
    )

