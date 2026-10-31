"""
Base detector interface and finding draft container.
"""

from abc import ABC, abstractmethod
from typing import Any, Optional
from pydantic import BaseModel, Field


class FindingDraft(BaseModel):
    rule_id: str
    language: str
    severity: str  # critical, high, medium, low, info
    confidence: str  # Measured, Heuristic
    file_path: str
    line_start: int
    line_end: int
    affected_symbol: Optional[str] = None
    description: str
    evidence_json: dict[str, Any] = Field(default_factory=dict)
    priority_score: float = 0.0
    remediation_advice: str = ""


class BaseDetector(ABC):
    rule_id: str
    name: str
    category: str
    severity: str
    confidence: str
    false_positive_notes: str
    remediation_template: str

    def __init__(self, thresholds: Optional[dict[str, Any]] = None) -> None:
        self.thresholds = thresholds or {}

    @abstractmethod
    def detect(self, analysis_context: dict[str, Any]) -> list[FindingDraft]:
        """Runs detector analysis against parsed files and metrics in the context."""
        pass

