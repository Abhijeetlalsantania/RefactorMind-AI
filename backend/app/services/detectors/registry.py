"""
Detector registry and pipeline executor.
"""

from typing import Any, Optional
from backend.app.services.detectors.base import BaseDetector, FindingDraft
from backend.app.services.detectors.implementations import (
    LongMethodDetector,
    DeepNestingDetector,
    DuplicateCodeDetector,
    GodClassDetector,
    ComplexConditionalDetector,
    MagicNumberDetector,
    ExcessiveCouplingDetector,
    DeadCodeDetector,
    LongParameterListDetector,
    BroadExceptDetector,
    GlobalStateDetector,
    HardcodedSecretDetector,
)

ALL_DETECTORS: list[type[BaseDetector]] = [
    LongMethodDetector,
    DeepNestingDetector,
    DuplicateCodeDetector,
    GodClassDetector,
    ComplexConditionalDetector,
    MagicNumberDetector,
    ExcessiveCouplingDetector,
    DeadCodeDetector,
    LongParameterListDetector,
    BroadExceptDetector,
    GlobalStateDetector,
    HardcodedSecretDetector,
]


class DetectorRegistry:
    def __init__(self, custom_thresholds: Optional[dict[str, Any]] = None) -> None:
        self.thresholds = custom_thresholds or {}
        self.detectors: list[BaseDetector] = [
            cls(thresholds=self.thresholds.get(cls.rule_id, {}))
            for cls in ALL_DETECTORS
        ]

    def run_all(self, analysis_context: dict[str, Any]) -> list[FindingDraft]:
        """Runs all 12 detectors and aggregates findings."""
        findings: list[FindingDraft] = []
        for detector in self.detectors:
            try:
                results = detector.detect(analysis_context)
                findings.extend(results)
            except Exception as e:
                # Log error and keep pipeline resilient
                print(f"[ERROR] Detector {detector.rule_id} failed: {e}")
        return findings

