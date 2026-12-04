"""
In-process background analysis queue with progress reporting.
Easily swappable with Celery/Redis in enterprise deployments.
"""

from datetime import datetime, timezone
from pathlib import Path
from typing import Any
import threading
from sqlalchemy.orm import Session
from backend.app.core.database import SessionLocal
from backend.app.models import AnalysisRun, Finding, RepositorySnapshot, RepositoryFile
from backend.app.services.parsing.python_parser import parse_python_source
from backend.app.services.parsing.js_parser import parse_javascript_source
from backend.app.services.metrics.duplication import find_code_duplicates
from backend.app.services.metrics.coupling import analyze_repository_coupling
from backend.app.services.detectors.registry import DetectorRegistry
from backend.app.services.prioritisation.scoring import (
    calculate_code_health_score,
    calculate_tech_debt_hours,
    score_and_rank_findings,
    extract_top_quick_wins,
)


def run_analysis_pipeline_sync(run_id: str, custom_thresholds: dict[str, Any] | None = None) -> None:
    """Executes the full static analysis pipeline synchronously on a background thread."""
    db: Session = SessionLocal()
    try:
        run = db.query(AnalysisRun).filter(AnalysisRun.id == run_id).first()
        if not run:
            return

        run.status = "RUNNING"
        run.progress_pct = 10
        run.progress_message = "Discovering files and loading snapshots..."
        db.commit()

        snapshot: RepositorySnapshot = run.snapshot
        repo_files = db.query(RepositoryFile).filter(RepositoryFile.snapshot_id == snapshot.id).all()

        # Step 1: Parse Files
        run.progress_pct = 25
        run.progress_message = f"Parsing {len(repo_files)} source files..."
        db.commit()

        parsed_files = []
        files_for_duplication = []

        for f in repo_files:
            content = f.content or ""
            if f.language in ("python", "javascript", "typescript"):
                files_for_duplication.append({"path": f.path, "content": content})

            if f.language == "python":
                pf = parse_python_source(content, f.path)
                parsed_files.append(pf)
            elif f.language in ("javascript", "typescript"):
                pf = parse_javascript_source(content, f.path)
                parsed_files.append(pf)

        # Step 2: Compute Structural Metrics
        run.progress_pct = 50
        run.progress_message = "Analyzing code duplication and dependency coupling..."
        db.commit()

        duplicates = find_code_duplicates(files_for_duplication)
        coupling = analyze_repository_coupling(parsed_files)

        analysis_context = {
            "parsed_files": parsed_files,
            "duplicates": duplicates,
            "coupling": coupling,
            "total_lines": snapshot.total_lines,
        }

        # Step 3: Run the 12 Detectors
        run.progress_pct = 75
        run.progress_message = "Executing 12 anti-pattern detectors..."
        db.commit()

        registry = DetectorRegistry(custom_thresholds=custom_thresholds)
        draft_findings = registry.run_all(analysis_context)

        # Step 4: Prioritisation, Health Score, and Tech Debt
        run.progress_pct = 90
        run.progress_message = "Scoring findings and calculating Code Health..."
        db.commit()

        ranked_findings = score_and_rank_findings(draft_findings)
        health_score, health_grade = calculate_code_health_score(ranked_findings, snapshot.total_lines)
        tech_debt = calculate_tech_debt_hours(ranked_findings)
        quick_wins = extract_top_quick_wins(ranked_findings, limit=5)

        # Step 5: Persist Findings
        for df in ranked_findings:
            db_finding = Finding(
                run_id=run.id,
                rule_id=df.rule_id,
                language=df.language,
                severity=df.severity,
                confidence=df.confidence,
                file_path=df.file_path,
                line_start=df.line_start,
                line_end=df.line_end,
                affected_symbol=df.affected_symbol,
                description=df.description,
                evidence_json=df.evidence_json,
                priority_score=df.priority_score,
                remediation_advice=df.remediation_advice,
                status="OPEN",
            )
            db.add(db_finding)

        run.health_score = health_score
        run.health_grade = health_grade
        run.tech_debt_hours = tech_debt
        run.summary = {
            "total_findings": len(ranked_findings),
            "critical_count": sum(1 for f in ranked_findings if f.severity == "critical"),
            "high_count": sum(1 for f in ranked_findings if f.severity == "high"),
            "medium_count": sum(1 for f in ranked_findings if f.severity == "medium"),
            "low_count": sum(1 for f in ranked_findings if f.severity == "low"),
            "info_count": sum(1 for f in ranked_findings if f.severity == "info"),
            "quick_win_ids": [f.affected_symbol for f in quick_wins],
            "duplicates_detected": len(duplicates),
        }
        run.progress_pct = 100
        run.progress_message = "Analysis completed."
        run.status = "COMPLETED"
        run.completed_at = datetime.now(timezone.utc)
        db.commit()

    except Exception as e:
        db.rollback()
        run = db.query(AnalysisRun).filter(AnalysisRun.id == run_id).first()
        if run:
            run.status = "FAILED"
            run.progress_message = f"Analysis failed: {str(e)}"
            db.commit()
    finally:
        db.close()


class JobQueue:
    """Manages asynchronous analysis executions."""
    @staticmethod
    def enqueue_analysis(run_id: str, custom_thresholds: dict[str, Any] | None = None) -> None:
        t = threading.Thread(
            target=run_analysis_pipeline_sync,
            args=(run_id, custom_thresholds),
            daemon=True,
        )
        t.start()

