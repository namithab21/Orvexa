"""Real Dashboard Analytics computed strictly from saved SQLite analysis records."""

from __future__ import annotations

from collections import Counter

from sqlalchemy import desc, select
from sqlalchemy.orm import Session

from app.models.db_models import AnalysisRecord
from app.services.analysis_service import _record_to_history_item
from app.schemas.preferences import DashboardStatsResponse


def get_dashboard_stats(db: Session) -> DashboardStatsResponse:
    """Compute real statistics from saved analyses. Returns zeroed empty metrics if no records exist."""
    rows = db.scalars(select(AnalysisRecord).order_by(desc(AnalysisRecord.created_at))).all()
    total = len(rows)

    if total == 0:
        return DashboardStatsResponse(
            total_analyses=0,
            high_or_critical_count=0,
            suspicious_count=0,
            low_risk_count=0,
            average_risk_score=0.0,
            category_distribution=[],
            risk_distribution=[],
            language_distribution=[],
            recent_analyses=[],
        )

    risk_counts = Counter(row.risk_level for row in rows)
    cat_counts = Counter(row.fraud_category_label for row in rows)
    lang_counts = Counter(row.detected_language for row in rows)

    avg_score = round(sum(row.risk_score for row in rows) / total, 1)

    category_distribution = [
        {"name": name, "count": count}
        for name, count in cat_counts.most_common(8)
    ]

    risk_order = ["LOW", "SUSPICIOUS", "HIGH RISK", "CRITICAL"]
    risk_distribution = [
        {"level": level, "count": risk_counts.get(level, 0)}
        for level in risk_order
        if risk_counts.get(level, 0) > 0
    ]

    lang_labels = {"en": "English", "kn": "Kannada", "hi": "Hindi"}
    language_distribution = [
        {"language": lang_labels.get(code, code.upper()), "code": code, "count": count}
        for code, count in lang_counts.most_common()
    ]

    recent = [_record_to_history_item(r) for r in rows[:6]]

    return DashboardStatsResponse(
        total_analyses=total,
        high_or_critical_count=risk_counts.get("HIGH RISK", 0) + risk_counts.get("CRITICAL", 0),
        suspicious_count=risk_counts.get("SUSPICIOUS", 0),
        low_risk_count=risk_counts.get("LOW", 0),
        average_risk_score=avg_score,
        category_distribution=category_distribution,
        risk_distribution=risk_distribution,
        language_distribution=language_distribution,
        recent_analyses=recent,
    )

