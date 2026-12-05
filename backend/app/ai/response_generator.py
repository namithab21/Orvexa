"""Module 5 & Section 6: Localized Multilingual Response Generation (English, Kannada, Hindi)."""

from __future__ import annotations

from typing import Dict, List

from app.ai.fraud_classifier import FraudClassificationOutput
from app.ai.risk_engine import RiskAssessmentOutput
from app.knowledge_base.loader import get_reporting_info, load_knowledge_base
from app.schemas.analysis import LocalizedSafetyContent, ManipulationStrategyResult, RiskLevel

_RISK_HEADLINES: Dict[str, Dict[RiskLevel, str]] = {
    "en": {
        "LOW": "Low Risk — No strong scam manipulation detected, but always stay cautious.",
        "SUSPICIOUS": "Suspicious Communication — Verify independently before acting.",
        "HIGH RISK": "High Risk — Likely fraudulent attempt using psychological manipulation.",
        "CRITICAL": "Critical Risk — Strong fraud & manipulation signals detected. Do not comply.",
    },
    "kn": {
        "LOW": "ಕಡಿಮೆ ಅಪಾಯ — ಪ್ರಮುಖ ವಂಚನೆ ತಂತ್ರಗಳು ಕಂಡುಬಂದಿಲ್ಲ, ಆದರೂ ಎಚ್ಚರದಿಂದಿರಿ.",
        "SUSPICIOUS": "ಅನುಮಾನಾಸ್ಪದ ಸಂದೇಶ — ಕ್ರಮ ಕೈಗೊಳ್ಳುವ ಮೊದಲು ಅಧಿಕೃತವಾಗಿ ಪರಿಶೀಲಿಸಿ.",
        "HIGH RISK": "ಹೆಚ್ಚಿನ ಅಪಾಯ — ಮಾನಸಿಕ ಒತ್ತಡ ಬಳಸುವ ವಂಚನೆಯ ಸಾಧ್ಯತೆ ಹೆಚ್ಚು.",
        "CRITICAL": "ತೀವ್ರ ಅಪಾಯ — ಬಲವಾದ ವಂಚನೆ ಸೂಚನೆಗಳು ಕಂಡುಬಂದಿವೆ. ತಕ್ಷಣ ನಿಲ್ಲಿಸಿ.",
    },
    "hi": {
        "LOW": "कम जोखिम — कोई बड़ा धोखाधड़ी संकेत नहीं मिला, फिर भी सावधान रहें।",
        "SUSPICIOUS": "संदिग्ध संदेश — कोई भी कदम उठाने से पहले स्वतंत्र रूप से जांच करें।",
        "HIGH RISK": "उच्च जोखिम — यह मानसिक दबाव का उपयोग करने वाला संभावित धोखाधड़ी प्रयास है।",
        "CRITICAL": "गंभीर जोखिम — धोखाधड़ी और दबाव के मजबूत संकेत मिले हैं। बिल्कुल भरोसा न करें।",
    },
}

_LOW_RISK_EXPLANATIONS = {
    "en": "No strong scam indicators or manipulative pressure tactics were identified in this text. If it mentions a bank or payment, confirm through your official app rather than replying directly.",
    "kn": "ಈ ಸಂದೇಶದಲ್ಲಿ ಬಲವಾದ ವಂಚನೆ ಅಥವಾ ಒತ್ತಡದ ತಂತ್ರಗಳು ಕಂಡುಬಂದಿಲ್ಲ. ಬ್ಯಾಂಕ್ ಅಥವಾ ಹಣಕ್ಕೆ ಸಂಬಂಧಿಸಿದ್ದರೆ, ಅಧಿಕೃತ ಆ್ಯಪ್ ಮೂಲಕ ಖಚಿತಪಡಿಸಿಕೊಳ್ಳಿ.",
    "hi": "इस संदेश में धोखाधड़ी या मानसिक दबाव के मजबूत संकेत नहीं मिले। यदि यह बैंक या भुगतान से जुड़ा है, तो सीधे जवाब देने के बजाय आधिकारिक ऐप से पुष्टि करें।",
}

_LOW_RISK_ACTIONS = {
    "en": [
        "No immediate scam tactics detected, though you should still avoid clicking unexpected links.",
        "Confirm important financial updates inside your official bank or service app.",
    ],
    "kn": [
        "ತಕ್ಷಣದ ವಂಚನೆ ತಂತ್ರ ಕಂಡುಬಂದಿಲ್ಲ, ಆದರೂ ಅಪರಿಚಿತ ಲಿಂಕ್‌ಗಳನ್ನು ಕ್ಲಿಕ್ ಮಾಡಬೇಡಿ.",
        "ಪ್ರಮುಖ ಹಣಕಾಸು ಮಾಹಿತಿಯನ್ನು ಅಧಿಕೃತ ಆ್ಯಪ್‌ನಲ್ಲಿ ಪರಿಶೀಲಿಸಿ.",
    ],
    "hi": [
        "तत्काल कोई ठगी की चाल नहीं दिखी, फिर भी अनजान लिंक पर क्लिक न करें।",
        "महत्वपूर्ण वित्तीय अपडेट की पुष्टि आधिकारिक ऐप में ही करें।",
    ],
}


def build_localized_responses(
    classification: FraudClassificationOutput,
    manipulations: List[ManipulationStrategyResult],
    risk: RiskAssessmentOutput,
) -> Dict[str, LocalizedSafetyContent]:
    """Generate reviewed, natural localized safety guidance for en, kn, and hi."""
    kb = load_knowledge_base()
    categories = kb.get("fraud_categories", {})
    tactics_kb = kb.get("manipulation_tactics", {})
    cat_entry = categories.get(classification.primary_category, categories["other_suspicious"])

    detected_tactics = [m for m in manipulations if m.detected]
    localized_map: Dict[str, LocalizedSafetyContent] = {}

    for lang in ("en", "kn", "hi"):
        cat_label = cat_entry.get("labels", {}).get(lang) or cat_entry.get("labels", {}).get("en", "")
        cat_desc = cat_entry.get("description", {}).get(lang) or cat_entry.get("description", {}).get("en", "")
        headline = _RISK_HEADLINES[lang][risk.risk_level]

        tactic_names_local = []
        tactics_localized: Dict[str, Dict[str, str]] = {}
        for m in detected_tactics:
            t_kb = tactics_kb.get(m.id, {})
            t_name = t_kb.get("names", {}).get(lang) or m.name
            t_expl = t_kb.get("explanation", {}).get(lang) or m.explanation
            t_dang = t_kb.get("why_dangerous", {}).get(lang) or m.why_dangerous
            tactic_names_local.append(t_name)
            tactics_localized[m.id] = {
                "name": t_name,
                "explanation": t_expl,
                "why_dangerous": t_dang,
            }

        if risk.risk_level == "LOW" and not detected_tactics:
            explanation = _LOW_RISK_EXPLANATIONS[lang]
            immediate_actions = list(_LOW_RISK_ACTIONS[lang])
            avoid_actions = list(cat_entry.get("avoid_actions", {}).get(lang, []))
        else:
            tactic_list_str = ", ".join(tactic_names_local[:4])
            if lang == "en":
                tactic_part = (
                    f" It uses psychological tactics such as {tactic_list_str} to push you into acting without verifying."
                    if tactic_list_str
                    else ""
                )
                explanation = f"{cat_desc}{tactic_part}"
            elif lang == "kn":
                tactic_part = (
                    f" ನೀವು ಪರಿಶೀಲಿಸದಂತೆ ತಡೆಯಲು {tactic_list_str} ತಂತ್ರಗಳನ್ನು ಬಳಸಲಾಗಿದೆ."
                    if tactic_list_str
                    else ""
                )
                explanation = f"{cat_desc}{tactic_part}"
            else:
                tactic_part = (
                    f" आपको जांच करने से रोकने के लिए {tactic_list_str} जैसी चालों का उपयोग किया गया है।"
                    if tactic_list_str
                    else ""
                )
                explanation = f"{cat_desc}{tactic_part}"

            immediate_actions = list(
                cat_entry.get("immediate_actions", {}).get(lang)
                or cat_entry.get("immediate_actions", {}).get("en", [])
            )
            avoid_actions = list(
                cat_entry.get("avoid_actions", {}).get(lang)
                or cat_entry.get("avoid_actions", {}).get("en", [])
            )

        reporting = get_reporting_info(lang)

        # Build concise, actionable voice script (easy to listen to, not a long technical report)
        first_action = immediate_actions[0] if immediate_actions else ""
        second_action = immediate_actions[1] if len(immediate_actions) > 1 else ""
        if lang == "en":
            voice_script = (
                f"Safety alert: {headline} "
                f"Detected category: {cat_label}. "
                f"{first_action} {second_action}"
            ).strip()
        elif lang == "kn":
            voice_script = (
                f"ಸುರಕ್ಷತಾ ಎಚ್ಚರಿಕೆ: {headline} "
                f"ವರ್ಗ: {cat_label}. "
                f"{first_action} {second_action}"
            ).strip()
        else:
            voice_script = (
                f"सुरक्षा चेतावनी: {headline} "
                f"श्रेणी: {cat_label}. "
                f"{first_action} {second_action}"
            ).strip()

        localized_map[lang] = LocalizedSafetyContent(
            language=lang,
            category_label=cat_label,
            risk_headline=headline,
            explanation=explanation,
            voice_script=voice_script,
            immediate_actions=immediate_actions,
            avoid_actions=avoid_actions,
            reporting_guidance=reporting,
            tactics_localized=tactics_localized,
        )

    return localized_map

