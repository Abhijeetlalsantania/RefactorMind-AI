"""
Prioritisation, Health Score calculation, and Top 5 Quick Wins ranking.
"""

import math
from typing import Any
from backend.app.services.detectors.base import FindingDraft

SEVERITY_WEIGHTS = {
    "critical": 8.0,
    "high": 5.0,
    "medium": 3.0,
    "low": 1.0,
    "info": 0.25,
}

SEVERITY_RANKS = {
    "critical": 5.0,
    "high": 4.0,
    "medium": 3.0,
    "low": 2.0,
    "info": 1.0,
}

CONFIDENCE_WEIGHTS = {
    "Measured": 1.2,
    "Heuristic": 1.0,
}

TECH_DEBT_HOURS_PER_FINDING = {
    "critical": 4.0,
    "high": 2.0,
    "medium": 1.0,
    "low": 0.25,
    "info": 0.1,
}

DETECTOR_EFFORT_ESTIMATES = {
    "MAGIC_NUMBER": 1.0,
    "BROAD_EXCEPT": 1.5,
    "DEAD_CODE": 1.0,
    "LONG_PARAMETER_LIST": 2.0,
    "COMPLEX_CONDITIONAL": 2.5,
    "GLOBAL_STATE": 3.0,
    "HARDCODED_SECRET": 1.5,
    "DEEP_NESTING": 3.0,
    "LONG_METHOD": 3.5,
    "DUPLICATE_CODE": 4.0,
    "EXCESSIVE_COUPLING": 4.5,
    "GOD_CLASS": 5.0,
}


def calculate_code_health_score(findings: list[FindingDraft], total_lines: int) -> tuple[float, str]:
    """
    Computes Code Health Score (0 to 100) and letter grade (A-F) using a calibrated
    exponential decay over severity-weighted smell density per KLOC so scores remain
    meaningfully differentiated across clean, typical, and legacy repositories.
    """
    if total_lines <= 0 or not findings:
        return 100.0, "A"

    total_penalty = sum(SEVERITY_WEIGHTS.get(f.severity.lower(), 1.0) for f in findings)
    kloc = max(0.1, total_lines / 1000.0)
    penalty_normalized = total_penalty / kloc

    score = 100.0 * math.exp(-penalty_normalized / 95.0)
    score = round(max(0.0, min(100.0, score)), 1)

    if score >= 90.0:
        grade = "A"
    elif score >= 80.0:
        grade = "B"
    elif score >= 70.0:
        grade = "C"
    elif score >= 60.0:
        grade = "D"
    else:
        grade = "F"

    return score, grade


def calculate_tech_debt_hours(findings: list[FindingDraft]) -> float:
    """Computes total estimated technical debt in hours."""
    total_hours = sum(TECH_DEBT_HOURS_PER_FINDING.get(f.severity.lower(), 0.5) for f in findings)
    return round(total_hours, 1)


def score_and_rank_findings(findings: list[FindingDraft]) -> list[FindingDraft]:
    """
    Computes priority scores for each finding and sorts by priority descending.
    """
    for f in findings:
        sev_rank = SEVERITY_RANKS.get(f.severity.lower(), 1.0)
        conf_wt = CONFIDENCE_WEIGHTS.get(f.confidence, 1.0)
        effort = DETECTOR_EFFORT_ESTIMATES.get(f.rule_id, 3.0)

        # Base priority score: higher severity & confidence = higher score
        base_priority = (sev_rank * 20.0) * conf_wt
        f.priority_score = round(base_priority, 1)

    # Sort descending by priority score
    findings.sort(key=lambda x: x.priority_score, reverse=True)
    return findings


def extract_top_quick_wins(findings: list[FindingDraft], limit: int = 5) -> list[FindingDraft]:
    """
    Extracts Top Quick Wins: high impact relative to low effort.
    Ratio = (severity_rank * confidence_weight) / effort.
    """
    scored = []
    for f in findings:
        sev_rank = SEVERITY_RANKS.get(f.severity.lower(), 1.0)
        conf_wt = CONFIDENCE_WEIGHTS.get(f.confidence, 1.0)
        effort = DETECTOR_EFFORT_ESTIMATES.get(f.rule_id, 3.0)
        ratio = (sev_rank * conf_wt) / effort
        scored.append((ratio, f))

    scored.sort(key=lambda x: x[0], reverse=True)
    return [item[1] for item in scored[:limit]]

