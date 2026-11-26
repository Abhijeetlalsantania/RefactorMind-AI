"""
SQLAlchemy ORM models for RefactorMind AI.
"""

from datetime import datetime, timezone
import uuid
from sqlalchemy import (
    Column,
    String,
    Integer,
    Float,
    DateTime,
    ForeignKey,
    Text,
    JSON,
    Enum,
)
from sqlalchemy.orm import relationship
from backend.app.core.database import Base


def generate_uuid() -> str:
    return str(uuid.uuid4())


class Project(Base):
    __tablename__ = "projects"

    id = Column(String, primary_key=True, default=generate_uuid)
    name = Column(String, nullable=False)
    description = Column(Text, nullable=True)
    source_type = Column(String, default="sample")  # zip, github, snippet, sample
    source_reference = Column(String, nullable=True)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))

    snapshots = relationship("RepositorySnapshot", back_populates="project", cascade="all, delete-orphan")
    analysis_runs = relationship("AnalysisRun", back_populates="project", cascade="all, delete-orphan")
    audit_events = relationship("AuditEvent", back_populates="project", cascade="all, delete-orphan")


class RepositorySnapshot(Base):
    __tablename__ = "repository_snapshots"

    id = Column(String, primary_key=True, default=generate_uuid)
    project_id = Column(String, ForeignKey("projects.id"), nullable=False)
    snapshot_path = Column(String, nullable=False)
    hash_manifest = Column(JSON, default=dict)  # relative_path -> sha256
    total_files = Column(Integer, default=0)
    supported_files = Column(Integer, default=0)
    unsupported_files = Column(Integer, default=0)
    total_lines = Column(Integer, default=0)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))

    project = relationship("Project", back_populates="snapshots")
    files = relationship("RepositoryFile", back_populates="snapshot", cascade="all, delete-orphan")
    analysis_runs = relationship("AnalysisRun", back_populates="snapshot", cascade="all, delete-orphan")


class RepositoryFile(Base):
    __tablename__ = "repository_files"

    id = Column(String, primary_key=True, default=generate_uuid)
    snapshot_id = Column(String, ForeignKey("repository_snapshots.id"), nullable=False)
    path = Column(String, nullable=False)
    language = Column(String, nullable=False)  # python, javascript, typescript, unsupported
    lines_of_code = Column(Integer, default=0)
    sha256_hash = Column(String, nullable=False)
    content = Column(Text, nullable=True)

    snapshot = relationship("RepositorySnapshot", back_populates="files")


class AnalysisRun(Base):
    __tablename__ = "analysis_runs"

    id = Column(String, primary_key=True, default=generate_uuid)
    project_id = Column(String, ForeignKey("projects.id"), nullable=False)
    snapshot_id = Column(String, ForeignKey("repository_snapshots.id"), nullable=False)
    status = Column(String, default="PENDING")  # PENDING, RUNNING, COMPLETED, FAILED
    progress_pct = Column(Integer, default=0)
    progress_message = Column(String, default="Queued")
    health_score = Column(Float, default=100.0)
    health_grade = Column(String, default="A")
    tech_debt_hours = Column(Float, default=0.0)
    summary = Column(JSON, default=dict)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))
    completed_at = Column(DateTime, nullable=True)

    project = relationship("Project", back_populates="analysis_runs")
    snapshot = relationship("RepositorySnapshot", back_populates="analysis_runs")
    findings = relationship("Finding", back_populates="run", cascade="all, delete-orphan")


class Finding(Base):
    __tablename__ = "findings"

    id = Column(String, primary_key=True, default=generate_uuid)
    run_id = Column(String, ForeignKey("analysis_runs.id"), nullable=False)
    rule_id = Column(String, nullable=False)
    language = Column(String, nullable=False)
    severity = Column(String, nullable=False)  # critical, high, medium, low, info
    confidence = Column(String, default="Measured")  # Measured, Heuristic
    file_path = Column(String, nullable=False)
    line_start = Column(Integer, nullable=False)
    line_end = Column(Integer, nullable=False)
    affected_symbol = Column(String, nullable=True)
    description = Column(Text, nullable=False)
    evidence_json = Column(JSON, default=dict)
    priority_score = Column(Float, default=0.0)
    remediation_advice = Column(Text, nullable=True)
    status = Column(String, default="OPEN")  # OPEN, ACCEPTED, REJECTED, DEFERRED

    run = relationship("AnalysisRun", back_populates="findings")
    suggestions = relationship("Suggestion", back_populates="finding", cascade="all, delete-orphan")


class Suggestion(Base):
    __tablename__ = "suggestions"

    id = Column(String, primary_key=True, default=generate_uuid)
    finding_id = Column(String, ForeignKey("findings.id"), nullable=False)
    provider = Column(String, default="offline_demo")  # offline_demo, gemini
    title = Column(String, nullable=False)
    rationale = Column(Text, nullable=False)
    risks = Column(Text, nullable=False)
    unified_diff = Column(Text, nullable=True)
    analogy = Column(Text, nullable=True)
    modified_code = Column(Text, nullable=True)
    status = Column(String, default="UNVERIFIED")  # UNVERIFIED, ACCEPTED, REJECTED, DEFERRED
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))

    finding = relationship("Finding", back_populates="suggestions")
    validations = relationship("ValidationResult", back_populates="suggestion", cascade="all, delete-orphan")


class ValidationResult(Base):
    __tablename__ = "validation_results"

    id = Column(String, primary_key=True, default=generate_uuid)
    suggestion_id = Column(String, ForeignKey("suggestions.id"), nullable=False)
    syntax_check = Column(String, default="skipped")  # passed, failed, skipped
    test_check = Column(String, default="limited")    # passed, limited, failed, skipped
    linter_check = Column(String, default="skipped")  # passed, failed, skipped
    outcome = Column(String, default="limited")       # passed, limited, failed, error
    details = Column(JSON, default=dict)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))

    suggestion = relationship("Suggestion", back_populates="validations")


class AuditEvent(Base):
    __tablename__ = "audit_events"

    id = Column(String, primary_key=True, default=generate_uuid)
    project_id = Column(String, ForeignKey("projects.id"), nullable=True)
    action = Column(String, nullable=False)
    actor = Column(String, default="developer")
    details_json = Column(JSON, default=dict)
    timestamp = Column(DateTime, default=lambda: datetime.now(timezone.utc))

    project = relationship("Project", back_populates="audit_events")

