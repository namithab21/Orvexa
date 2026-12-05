"""Module 3: Psychological Manipulation Detection with Verbatim Evidence Extraction."""

from __future__ import annotations

import re
from typing import Dict, List

from app.knowledge_base.loader import load_knowledge_base
from app.schemas.analysis import ManipulationStrategyResult

_PROTECTIVE_NEGATION_RE = re.compile(
    r"(never\s+(share|disclose|give|tell|ask(\s+you)?\s+for)|"
    r"do\s+not\s+(share|disclose|give|tell)|"
    r"don't\s+(share|disclose|give|tell)|"
    r"bank\s+(never|will\s+not)\s+ask|"
    r"न\s+बताएं|साझा\s+न\s+करें|कभी\s+नहीं\s+मांगता|"
    r"ಹಂಚಿಕೊಳ್ಳಬೇಡಿ|ಹೇಳಬೇಡಿ|ಕೇಳುವುದಿಲ್ಲ)",
    re.IGNORECASE,
)


def detect_manipulation_strategies(text: str, output_language: str = "en") -> List[ManipulationStrategyResult]:
    """Detect all matching psychological manipulation strategies and extract exact evidence excerpts."""
    kb = load_knowledge_base()
    tactics_kb: Dict[str, dict] = kb.get("manipulation_tactics", {})
    results: List[ManipulationStrategyResult] = []

    for tactic_id, tactic in tactics_kb.items():
        patterns = tactic.get("patterns", [])
        evidence_matches: List[str] = []
        seen_lower = set()

        for raw_pattern in patterns:
            try:
                regex = re.compile(raw_pattern, flags=re.IGNORECASE | re.UNICODE)
            except re.error:
                continue

            for match in regex.finditer(text):
                snippet = match.group(0).strip()
                if not snippet:
                    continue

                # Avoid flagging protective bank safety warnings ("Never share your OTP") as credential extraction
                if tactic_id == "credential_extraction":
                    context_start = max(0, match.start() - 40)
                    context_window = text[context_start : match.end()]
                    if _PROTECTIVE_NEGATION_RE.search(context_window):
                        continue

                if snippet.lower() not in seen_lower:
                    seen_lower.add(snippet.lower())
                    evidence_matches.append(snippet)

        detected = len(evidence_matches) > 0
        names = tactic.get("names", {})
        explanations = tactic.get("explanation", {})
        dangers = tactic.get("why_dangerous", {})

        results.append(
            ManipulationStrategyResult(
                id=tactic_id,
                name=names.get("en", tactic_id),
                localized_name=names.get(output_language) or names.get("en", tactic_id),
                detected=detected,
                evidence=evidence_matches[:6],
                explanation=explanations.get(output_language) or explanations.get("en", ""),
                why_dangerous=dangers.get(output_language) or dangers.get("en", ""),
            )
        )

    return results
