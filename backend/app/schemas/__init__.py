"""
Pydantic schemas for request validation and response serialization.
"""

from datetime import datetime
from typing import Any, Optional
from pydantic import BaseModel, ConfigDict, Field


class ProjectCreate(BaseModel):
    name: str
    description: Optional[str] = None
    source_type: str = "sample"  # zip, github, snippet, sample
    source_reference: Optional[str] = None


class ProjectResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    name: str
    description: Optional[str] = None
    source_type: str
    source_reference: Optional[str] = None
    created_at: datetime


class SnapshotResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    project_id: str
    snapshot_path: str
    hash_manifest: dict[str, str]
    total_files: int
    supported_files: int
    unsupported_files: int
    total_lines: int
    created_at: datetime


class FindingResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    run_id: str
    rule_id: str
    language: str
    severity: str
    confidence: str
    file_path: str
    line_start: int
    line_end: int
    affected_symbol: Optional[str] = None
    description: str
    evidence_json: dict[str, Any]
    priority_score: float
    remediation_advice: Optional[str] = None
    status: str


class SuggestionResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    finding_id: str
    provider: str
    title: str
    rationale: str
    risks: str
    unified_diff: Optional[str] = None
    analogy: Optional[str] = None
    modified_code: Optional[str] = None
    status: str
    created_at: datetime


class ValidationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    suggestion_id: str
    syntax_check: str
    test_check: str
    linter_check: str
    outcome: str
    details: dict[str, Any]
    created_at: datetime


class AnalysisRunResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    project_id: str
    snapshot_id: str
    status: str
    progress_pct: int
    progress_message: str
    health_score: float
    health_grade: str
    tech_debt_hours: float
    summary: dict[str, Any]
    created_at: datetime
    completed_at: Optional[datetime] = None


class QuickScanRequest(BaseModel):
    code: str
    language: str = "python"  # python, javascript, typescript
    filename: Optional[str] = "snippet"


class QuickScanResponse(BaseModel):
    language: str
    total_lines: int
    health_score: float
    health_grade: str
    findings: list[FindingResponse]
    quick_wins: list[FindingResponse]


class AuditEventResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    project_id: Optional[str] = None
    action: str
    actor: str
    details_json: dict[str, Any]
    timestamp: datetime


class DecisionRequest(BaseModel):
    decision: str  # ACCEPT, REJECT, DEFER
    actor: str = "developer"
    comment: Optional[str] = None


class EngineSettingsSchema(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    ai_provider: str = "gemini"
    beginner_mode: bool = True
    max_lines_method: int = 50
    max_complexity: int = 10
    max_nesting_depth: int = 3
    max_parameters: int = 5
    max_coupling: int = 10
    sandbox_timeout_sec: int = 10
    exclusions: list[str] = Field(default_factory=list)


class SampleBenchmarkResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    sample_key: str
    title: str
    language_label: str
    lines_of_code: int
    smells_summary: str
    description: str
    tags: list[str]
    accent_color: str
    example_snippet: str
    example_language: str


class AntiPatternGuideResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    name: str
    category: str
    severity: str
    confidence: str
    what_is_it: str
    beginner_analogy: str
    why_it_hurts: str
    when_its_ok: str
    metric_rule: str
    before_code: str
    after_code: str


class GlossaryTermResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    term: str
    definition: str


class PipelineStageDocResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    title: str
    subtitle: str
    icon_name: str
    tech: str
    details: list[str]
    viva_note: str


class VivaQuestionResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    question: str
    answer: str


class ArchitectureSpecResponse(BaseModel):
    stages: list[PipelineStageDocResponse]
    viva_questions: list[VivaQuestionResponse]

