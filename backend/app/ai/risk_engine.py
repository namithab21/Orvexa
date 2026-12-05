"""Module 4: Explainable Risk Assessment Engine."""

from __future__ import annotations

from dataclasses import dataclass
from typing import List

from app.ai.fraud_classifier import FraudClassificationOutput
from app.schemas.analysis import (
    ClassificationStatus,
    ConfidenceAndLimitations,
    ManipulationStrategyResult,
    RiskFactor,
    RiskLevel,
)


@dataclass
class RiskAssessmentOutput:
    risk_score: int
    risk_level: RiskLevel
    classification_status: ClassificationStatus
    risk_factors: List[RiskFactor]
    confidence_and_limitations: ConfidenceAndLimitations


def assess_risk(
    text: str,
    classification: FraudClassificationOutput,
    manipulations: List[ManipulationStrategyResult],
) -> RiskAssessmentOutput:
    """Calculate an explainable risk score strictly from documented risk factors."""
    detected_tactics = [m for m in manipulations if m.detected]
    tactic_ids = {m.id for m in detected_tactics}

    factors: List[RiskFactor] = []
    score = 0

    # 1. Category match contribution
    top_cat_score = max(classification.category_scores.values(), default=0)
    if top_cat_score >= 30:
        pts = 20
        factors.append(
            RiskFactor(
                factor="Strong Scam Pattern Match",
                points=pts,
                detail=f"Multiple high-signal phrases associated with {classification.primary_category_label}.",
            )
        )
        score += pts
    elif top_cat_score >= 18:
        pts = 12
        factors.append(
            RiskFactor(
                factor="Moderate Scam Pattern Match",
                points=pts,
                detail=f"Recognized keywords matching {classification.primary_category_label}.",
            )
        )
        score += pts

    # 2. OTP / Credential extraction
    if "credential_extraction" in tactic_ids:
        pts = 24
        factors.append(
            RiskFactor(
                factor="Credential / OTP / PIN Extraction",
                points=pts,
                detail="Requests or references sensitive credentials, OTPs, PINs, or remote access apps.",
            )
        )
        score += pts

    # 3. Financial pressure
    if "financial_pressure" in tactic_ids:
        pts = 18
        factors.append(
            RiskFactor(
                factor="Direct Financial / Fee Request",
                points=pts,
                detail="Pressures the recipient to transfer money, pay a fee, or make a deposit.",
            )
        )
        score += pts

    # 4. Threats & Fear induction
    if "threat_based_coercion" in tactic_ids:
        pts = 18
        factors.append(
            RiskFactor(
                factor="Threat-Based Coercion",
                points=pts,
                detail="Uses arrest, legal, warrant, or extortion threats to force compliance.",
            )
        )
        score += pts
    if "fear_induction" in tactic_ids:
        pts = 12
        factors.append(
            RiskFactor(
                factor="Fear Induction",
                points=pts,
                detail="Creates panic about blocked accounts, disconnected utilities, or penalties.",
            )
        )
        score += pts

    # 5. Artificial urgency & Secrecy
    if "artificial_urgency" in tactic_ids:
        pts = 10
        factors.append(
            RiskFactor(
                factor="Artificial Urgency",
                points=pts,
                detail="Imposes tight time pressure to discourage independent verification.",
            )
        )
        score += pts
    if "secrecy_enforcement" in tactic_ids:
        pts = 14
        factors.append(
            RiskFactor(
                factor="Secrecy Enforcement",
                points=pts,
                detail="Discourages speaking with family or disconnecting from a call.",
            )
        )
        score += pts

    # 6. Authority impersonation & Reward baiting
    if "authority_impersonation" in tactic_ids:
        pts = 10
        factors.append(
            RiskFactor(
                factor="Authority Impersonation Cue",
                points=pts,
                detail="Invokes banks, police, government agencies, or officials.",
            )
        )
        score += pts
    if "reward_baiting" in tactic_ids:
        pts = 12
        factors.append(
            RiskFactor(
                factor="Unrealistic Reward / Prize Bait",
                points=pts,
                detail="Offers lottery wins, cashback, or guaranteed daily profits.",
            )
        )
        score += pts

    # 7. Suspicious URLs / APK downloads
    if classification.has_shortened_url or classification.has_apk_reference:
        pts = 16
        factors.append(
            RiskFactor(
                factor="High-Risk Link or APK Reference",
                points=pts,
                detail="Contains a shortened URL or Android APK installation reference.",
            )
        )
        score += pts
    elif classification.has_suspicious_url and classification.has_action_directive:
        pts = 10
        factors.append(
            RiskFactor(
                factor="Actionable Embedded Link",
                points=pts,
                detail="Directs the recipient to open or verify through an embedded web link.",
            )
        )
        score += pts

    # 8. Multi-tactic compound manipulation bonus
    if len(detected_tactics) >= 3:
        pts = 14
        factors.append(
            RiskFactor(
                factor="Multi-Tactic Psychological Manipulation",
                points=pts,
                detail=f"Combines {len(detected_tactics)} distinct manipulation strategies simultaneously.",
            )
        )
        score += pts
    elif len(detected_tactics) == 2:
        pts = 7
        factors.append(
            RiskFactor(
                factor="Paired Manipulation Tactics",
                points=pts,
                detail="Uses two reinforcing psychological triggers together.",
            )
        )
        score += pts

    # 9. Legitimate safety advisory dampening
    if classification.has_safety_advisory and not classification.has_shortened_url and not classification.has_apk_reference:
        reduction = -22
        factors.append(
            RiskFactor(
                factor="Protective Safety Advisory Present",
                points=reduction,
                detail="Message explicitly warns not to share OTP/PIN and lacks high-risk links.",
            )
        )
        score += reduction

    bounded_score = max(0, min(100, score))

    # Map to 4 risk levels
    if bounded_score >= 75:
        risk_level: RiskLevel = "CRITICAL"
    elif bounded_score >= 50:
        risk_level = "HIGH RISK"
    elif bounded_score >= 25:
        risk_level = "SUSPICIOUS"
    else:
        risk_level = "LOW"

    # Distinguish suspicious vs likely fraudulent vs requires verification (never claims absolute confirmed fraud)
    if bounded_score >= 60:
        classification_status: ClassificationStatus = "likely_fraudulent"
    elif bounded_score >= 25:
        classification_status = "suspicious"
    elif len(detected_tactics) > 0 and not (classification.has_safety_advisory and bounded_score < 15):
        classification_status = "requires_verification"
    else:
        classification_status = "low_risk"

    # Confidence & limitations calculation
    signal_count = len(detected_tactics) + (1 if top_cat_score >= 18 else 0) + (1 if classification.has_suspicious_url else 0)
    if signal_count >= 4 and len(text) >= 40:
        conf_level = "high"
        conf_score = 0.89
    elif signal_count >= 2:
        conf_level = "moderate"
        conf_score = 0.74
    else:
        conf_level = "low"
        conf_score = 0.58

    limitations = [
        "Automated text analysis cannot verify caller identity, domain ownership, or sender headers independently.",
        "Confirmed fraud determination requires verification through your bank, official portal, or helpline 1930.",
    ]
    if len(text.strip()) < 25:
        limitations.append("Short messages provide limited context; analyze the full conversation or screenshot if available.")

    conf_note = (
        "Multiple corroborating manipulation tactics and scam patterns were detected."
        if conf_level == "high"
        else "Assessment is based on observable linguistic and structural cues in the submitted text."
    )

    return RiskAssessmentOutput(
        risk_score=bounded_score,
        risk_level=risk_level,
        classification_status=classification_status,
        risk_factors=factors,
        confidence_and_limitations=ConfidenceAndLimitations(
            confidence_level=conf_level,
            confidence_score=conf_score,
            note=conf_note,
            limitations=limitations,
            requires_independent_verification=True,
        ),
    )
