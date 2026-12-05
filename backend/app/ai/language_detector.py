"""Module 1: Multilingual Language & Script Identification (English, Kannada, Hindi, Mixed)."""

from __future__ import annotations

import re
from typing import List

from app.schemas.analysis import LanguageDetectionResult

_KANNADA_RE = re.compile(r"[\u0C80-\u0CFF]")
_DEVANAGARI_RE = re.compile(r"[\u0900-\u097F]")
_LATIN_RE = re.compile(r"[A-Za-z]")

_HINGLISH_MARKERS = {
    "aapka", "aapko", "khata", "bhejo", "batao", "turant", "paise", "paisa",
    "ghar", "baithe", "kare", "karo", "jayega", "nahi", "rupaye", "kijiye",
    "abhi", "jaldi", "band", "khole", "bataiye", "bheje", "kisi", "mat",
}

_KANGLISH_MARKERS = {
    "nimma", "khate", "hana", "kalsi", "kalisi", "heli", "madi", "tappade",
    "bega", "yaarigu", "beku", "aagide", "hogide", "namma", "idu", "baralu",
}


def detect_language(text: str) -> LanguageDetectionResult:
    """Identify script and language mix while preserving original text untouched."""
    kannada_chars = len(_KANNADA_RE.findall(text))
    hindi_chars = len(_DEVANAGARI_RE.findall(text))
    latin_chars = len(_LATIN_RE.findall(text))

    total_alpha = max(1, kannada_chars + hindi_chars + latin_chars)

    scripts: List[str] = []
    if latin_chars > 0:
        scripts.append("Latin")
    if kannada_chars > 0:
        scripts.append("Kannada")
    if hindi_chars > 0:
        scripts.append("Devanagari")

    tokens = set(re.findall(r"[a-z]+", text.lower()))
    hinglish_hits = len(tokens & _HINGLISH_MARKERS)
    kanglish_hits = len(tokens & _KANGLISH_MARKERS)

    detected_langs: List[str] = []
    if kannada_chars >= 3 or kanglish_hits >= 2:
        detected_langs.append("kn")
    if hindi_chars >= 3 or hinglish_hits >= 2:
        detected_langs.append("hi")
    if latin_chars >= 4:
        # If Latin text is purely transliterated and has significant local markers, still mark English if standard English words exist
        english_common = tokens & {
            "the", "is", "are", "your", "you", "will", "for", "and", "to", "from",
            "account", "bank", "click", "call", "urgent", "dear", "please", "with",
            "this", "that", "have", "has", "not", "been", "message", "link", "send",
            "money", "today", "job", "earn", "daily", "won", "prize", "parcel",
        }
        if english_common or (kannada_chars == 0 and hindi_chars == 0):
            detected_langs.append("en")

    if not detected_langs:
        detected_langs = ["en"]

    # Determine primary language
    scores = {
        "kn": (kannada_chars / total_alpha) + (0.15 * min(kanglish_hits, 4)),
        "hi": (hindi_chars / total_alpha) + (0.15 * min(hinglish_hits, 4)),
        "en": (latin_chars / total_alpha) - (0.08 * min(hinglish_hits + kanglish_hits, 4)),
    }
    primary_code = max(detected_langs, key=lambda code: scores.get(code, 0.0))

    is_mixed = len(detected_langs) > 1 or (
        (kannada_chars > 0 and latin_chars > 10) or (hindi_chars > 0 and latin_chars > 10)
    )

    name_map = {"en": "English", "kn": "Kannada", "hi": "Hindi"}
    if is_mixed:
        primary_name = f"Mixed ({' + '.join(name_map[c] for c in detected_langs)})"
    else:
        primary_name = name_map.get(primary_code, "English")

    confidence = round(min(0.98, 0.65 + (max(kannada_chars, hindi_chars, latin_chars) / total_alpha) * 0.3), 2)

    return LanguageDetectionResult(
        primary_code=primary_code,
        primary_name=primary_name,
        is_mixed=is_mixed,
        detected_languages=detected_langs,
        scripts_detected=scripts or ["Unknown"],
        confidence=confidence,
    )

