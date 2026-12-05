"""Loader and accessor for the versioned Fraud Knowledge Base."""

from __future__ import annotations

import json
from functools import lru_cache
from pathlib import Path
from typing import Any, Dict

KB_PATH = Path(__file__).resolve().parent / "fraud_kb.json"


@lru_cache(maxsize=1)
def load_knowledge_base() -> Dict[str, Any]:
    """Load and cache the versioned JSON fraud knowledge base."""
    with KB_PATH.open("r", encoding="utf-8") as fh:
        data = json.load(fh)
    return data


def get_reporting_info(language: str) -> str:
    kb = load_knowledge_base()
    localized = kb.get("reporting_info", {}).get("localized", {})
    return localized.get(language) or localized.get("en", "")

