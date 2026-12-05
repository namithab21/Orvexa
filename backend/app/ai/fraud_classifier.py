"""Module 2: Modular Multilingual Fraud Classification Engine."""

from __future__ import annotations

import re
from dataclasses import dataclass, field
from typing import Dict, List

from app.knowledge_base.loader import load_knowledge_base
from app.schemas.analysis import ManipulationStrategyResult

_URL_RE = re.compile(r"https?://[^\s<>\"']+|www\.[^\s<>\"']+", re.IGNORECASE)
_SHORTENER_RE = re.compile(r"(bit\.ly|tinyurl\.com|shorturl\.at|t\.co|rb\.gy|is\.gd|ngrok|cutt\.ly)", re.IGNORECASE)
_APK_RE = re.compile(r"\.apk\b", re.IGNORECASE)
_UPI_HANDLE_RE = re.compile(r"\b[a-zA-Z0-9._-]{2,}@(okaxis|okicici|okhdfcbank|oksbi|ybl|ibl|axl|paytm|upi)\b", re.IGNORECASE)
_MONEY_RE = re.compile(r"(₹|rs\.?|inr)\s*\d[\d,]*(?:\.\d+)?|\b\d[\d,]*\s*(?:rupees|lakh|lakhs|crore)\b", re.IGNORECASE)

# Explicit defensive / legitimate bank advisory phrases (prevents flagging genuine alerts as scams)
_SAFETY_ADVISORY_RE = re.compile(
    r"(never\s+share\s+(your\s+)?(otp|pin|cvv|password)|"
    r"bank\s+(never|will\s+not)\s+ask\s+(for\s+)?(otp|pin)|"
    r"do\s+not\s+share\s+(your\s+)?otp\s+with\s+anyone|"
    r"if\s+you\s+did\s+not\s+authorize\s+this\s+transaction|"
    r"visit\s+your\s+nearest\s+.*\bbranch\b|"
    r"ओटीपी\s+किसी\s+को\s+न\s+बताएं|"
    r"ಓಟಿಪಿ\s+ಯಾರಿಗೂ\s+ಹೇಳಬೇಡಿ)",
    re.IGNORECASE,
)

# Directive phrases indicating the sender is asking the user to act/click/pay/share
_ACTION_DIRECTIVE_RE = re.compile(
    r"(click|tap|open|visit|call|reply|send|share|forward|transfer|pay|deposit|scan|enter|update|verify|install|download|stay\s+on|"
    r"क्लिक|भेजें|बताएं|डालें|कॉल\s+करें|पैसे\s+भेज|स्कैन|"
    r"ಕ್ಲಿಕ್|ಕಳುಹಿಸಿ|ಹೇಳಿ|ನಮೂದಿಸಿ|ಕರೆ\s+ಮಾಡಿ|ಸ್ಕ್ಯಾನ್)",
    re.IGNORECASE,
)


@dataclass
class FraudClassificationOutput:
    primary_category: str
    primary_category_label: str
    secondary_categories: List[str]
    category_scores: Dict[str, int]
    evidence_excerpts: List[str]
    has_suspicious_url: bool
    has_shortened_url: bool
    has_apk_reference: bool
    has_money_mention: bool
    has_action_directive: bool
    has_safety_advisory: bool
    matched_signals: List[str] = field(default_factory=list)


def classify_fraud(
    text: str,
    manipulations: List[ManipulationStrategyResult],
    output_language: str = "en",
) -> FraudClassificationOutput:
    """Classify suspicious communication across 12 fraud categories using contextual rules and patterns."""
    kb = load_knowledge_base()
    categories: Dict[str, dict] = kb.get("fraud_categories", {})
    text_lower = text.lower()

    urls = _URL_RE.findall(text)
    has_suspicious_url = len(urls) > 0
    has_shortened_url = bool(_SHORTENER_RE.search(text))
    has_apk_reference = bool(_APK_RE.search(text))
    has_upi_handle = bool(_UPI_HANDLE_RE.search(text))
    has_money_mention = bool(_MONEY_RE.search(text))
    has_action_directive = bool(_ACTION_DIRECTIVE_RE.search(text))
    has_safety_advisory = bool(_SAFETY_ADVISORY_RE.search(text))

    detected_tactic_ids = {m.id for m in manipulations if m.detected}
    evidence_pool: List[str] = []
    seen_evidence = set()

    def _add_evidence(item: str) -> None:
        cleaned = item.strip()
        if cleaned and cleaned.lower() not in seen_evidence:
            seen_evidence.add(cleaned.lower())
            evidence_pool.append(cleaned)

    for m in manipulations:
        if m.detected:
            for ev in m.evidence:
                _add_evidence(ev)

    for url in urls[:3]:
        _add_evidence(url)

    category_scores: Dict[str, int] = {}

    for cat_id, cat_data in categories.items():
        if cat_id == "other_suspicious":
            continue

        score = 0
        strong_hits = 0
        context_hits = 0

        for phrase in cat_data.get("strong_phrases", []):
            if phrase.lower() in text_lower:
                strong_hits += 1
                idx = text_lower.find(phrase.lower())
                _add_evidence(text[idx : idx + len(phrase)])

        for word in cat_data.get("context_words", []):
            # Use word boundary check for short ASCII tokens to avoid false substring hits
            w_lower = word.lower()
            if w_lower.isascii() and len(w_lower) <= 5 and w_lower.isalpha():
                if re.search(rf"\b{re.escape(w_lower)}\b", text_lower):
                    context_hits += 1
            elif w_lower in text_lower:
                context_hits += 1

        if strong_hits > 0:
            score += min(45, strong_hits * 22)
        if context_hits >= 2:
            score += min(20, context_hits * 5)
        elif context_hits == 1 and (has_action_directive or len(detected_tactic_ids) >= 2):
            # Single keyword only contributes if paired with an action directive or multiple manipulation tactics
            score += 6

        # Category-specific structural boosts
        if cat_id == "phishing" and (has_shortened_url or has_apk_reference or (has_suspicious_url and has_action_directive)):
            score += 22
        if cat_id == "upi_payment_fraud" and (
            (has_upi_handle and has_action_directive)
            or (("upi" in text_lower or "qr" in text_lower or "ಯುಪಿಐ" in text_lower or "यूपीआई" in text_lower) and ("credential_extraction" in detected_tactic_ids or "reward_baiting" in detected_tactic_ids) and not has_safety_advisory)
        ):
            score += 22
        if cat_id == "otp_theft" and (
            "otp" in text_lower or "one time password" in text_lower or "ಓಟಿಪಿ" in text_lower or "ओटीपी" in text_lower
        ) and "credential_extraction" in detected_tactic_ids and has_action_directive and not has_safety_advisory:
            score += 20
        if cat_id == "digital_arrest" and "threat_based_coercion" in detected_tactic_ids and "authority_impersonation" in detected_tactic_ids:
            score += 20
        if cat_id in {"job_scams", "investment_scams", "lottery_reward_scams"} and "reward_baiting" in detected_tactic_ids and (has_money_mention or "financial_pressure" in detected_tactic_ids):
            score += 14

        # Penalize category score if message is clearly a legitimate advisory without suspicious links or pressure
        if has_safety_advisory and not has_shortened_url and not has_apk_reference and "financial_pressure" not in detected_tactic_ids and "threat_based_coercion" not in detected_tactic_ids:
            score = max(0, score - 25)

        if score > 0:
            category_scores[cat_id] = score

    # Sort candidate categories by score descending
    ranked = sorted(category_scores.items(), key=lambda kv: kv[1], reverse=True)

    # Determine primary category
    if ranked and ranked[0][1] >= 18:
        primary_category = ranked[0][0]
        secondary_categories = [cid for cid, sc in ranked[1:4] if sc >= 18]
    elif len(detected_tactic_ids) >= 2 or (has_suspicious_url and has_action_directive) or (len(detected_tactic_ids) >= 1 and has_action_directive and not has_safety_advisory):
        primary_category = "other_suspicious"
        secondary_categories = [cid for cid, sc in ranked[:2] if sc > 0]
    else:
        primary_category = "other_suspicious"
        secondary_categories = []

    cat_entry = categories.get(primary_category, categories["other_suspicious"])
    labels = cat_entry.get("labels", {})
    primary_label = labels.get(output_language) or labels.get("en", primary_category)

    matched_signals: List[str] = []
    if has_shortened_url:
        matched_signals.append("shortened_url")
    elif has_suspicious_url:
        matched_signals.append("embedded_url")
    if has_apk_reference:
        matched_signals.append("apk_download")
    if has_upi_handle:
        matched_signals.append("upi_handle")
    if has_money_mention:
        matched_signals.append("monetary_amount")
    if has_action_directive:
        matched_signals.append("action_directive")
    if has_safety_advisory:
        matched_signals.append("safety_advisory_present")

    return FraudClassificationOutput(
        primary_category=primary_category,
        primary_category_label=primary_label,
        secondary_categories=secondary_categories,
        category_scores=category_scores,
        evidence_excerpts=evidence_pool[:10],
        has_suspicious_url=has_suspicious_url,
        has_shortened_url=has_shortened_url,
        has_apk_reference=has_apk_reference,
        has_money_mention=has_money_mention,
        has_action_directive=has_action_directive,
        has_safety_advisory=has_safety_advisory,
        matched_signals=matched_signals,
    )
