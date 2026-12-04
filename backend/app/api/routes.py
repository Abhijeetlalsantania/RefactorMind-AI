"""
FastAPI REST controller routes for RefactorMind AI.
"""

from pathlib import Path
import os
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, Query, UploadFile, File, Form, Response
from sqlalchemy.orm import Session
from backend.app.core.database import get_db
from backend.app.core.config import settings, TEMP_WORKSPACE_DIR
from backend.app.core.seed import seed_reference_data_only, DEFAULT_EXCLUSIONS
from backend.app.models import (
    Project,
    RepositorySnapshot,
    RepositoryFile,
    AnalysisRun,
    Finding,
    Suggestion,
    ValidationResult,
    AuditEvent,
    AppSetting,
    SampleBenchmark,
    AntiPatternGuide,
    GlossaryTerm,
    PipelineStageDoc,
    VivaQuestion,
)
from backend.app.schemas import (
    ProjectCreate,
    ProjectResponse,
    SnapshotResponse,
    AnalysisRunResponse,
    FindingResponse,
    SuggestionResponse,
    ValidationResponse,
    QuickScanRequest,
    QuickScanResponse,
    AuditEventResponse,
    DecisionRequest,
    EngineSettingsSchema,
    SampleBenchmarkResponse,
    AntiPatternGuideResponse,
    GlossaryTermResponse,
    ArchitectureSpecResponse,
)
from backend.app.services.intake.scanner import (
    extract_zip_snapshot,
    clone_github_snapshot,
    create_snippet_snapshot,
    load_sample_snapshot,
)
from backend.app.services.intake.validators import IntakeValidationError
from backend.app.services.queue import JobQueue
from backend.app.services.reporting.exporter import (
    export_json_report,
    export_csv_report,
    export_html_report,
)
from backend.app.services.ai.offline_provider import OfflineDemoProvider
from backend.app.services.ai.gemini_provider import GeminiProvider
from backend.app.services.ai.redaction import redact_secrets_from_code
from backend.app.services.ai.validators import validate_patch_scope
from backend.app.services.validation.runner import (
    run_sandboxed_validation,
    backup_file_for_finding,
    restore_file_from_backup,
    apply_patch_to_file,
)
from backend.app.services.parsing.python_parser import parse_python_source
from backend.app.services.parsing.js_parser import parse_javascript_source
from backend.app.services.detectors.registry import DetectorRegistry
from backend.app.services.prioritisation.scoring import (
    calculate_code_health_score,
    score_and_rank_findings,
    extract_top_quick_wins,
)

router = APIRouter()


# ----------------------------------------------------
# 1. Projects
# ----------------------------------------------------
@router.post("/projects", response_model=ProjectResponse)
def create_project(data: ProjectCreate, db: Session = Depends(get_db)):
    project = Project(
        name=data.name,
        description=data.description,
        source_type=data.source_type,
        source_reference=data.source_reference,
    )
    db.add(project)
    db.commit()
    db.refresh(project)

    audit = AuditEvent(
        project_id=project.id,
        action="PROJECT_CREATED",
        details_json={"name": project.name, "source_type": project.source_type},
    )
    db.add(audit)
    db.commit()
    return project


@router.get("/projects", response_model=list[ProjectResponse])
def list_projects(db: Session = Depends(get_db)):
    return db.query(Project).order_by(Project.created_at.desc()).all()


@router.get("/projects/latest", response_model=ProjectResponse)
def get_latest_project(db: Session = Depends(get_db)):
    project = db.query(Project).order_by(Project.created_at.desc()).first()
    if not project:
        raise HTTPException(status_code=404, detail="No projects found in database.")
    return project


@router.get("/projects/{project_id}", response_model=ProjectResponse)
def get_project(project_id: str, db: Session = Depends(get_db)):
    if project_id == "latest":
        return get_latest_project(db)
    project = db.query(Project).filter(Project.id == project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found.")
    return project


# ----------------------------------------------------
# 2. Snapshots
# ----------------------------------------------------
@router.post("/projects/{project_id}/snapshots", response_model=SnapshotResponse)
async def create_snapshot(
    project_id: str,
    zip_file: Optional[UploadFile] = File(None),
    github_url: Optional[str] = Form(None),
    sample_name: Optional[str] = Form(None),
    db: Session = Depends(get_db),
):
    project = db.query(Project).filter(Project.id == project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found.")

    snapshot_dir = TEMP_WORKSPACE_DIR / f"proj_{project_id}_{int(Path().stat().st_mtime)}"
    snapshot_dir.mkdir(parents=True, exist_ok=True)

    try:
        if zip_file:
            temp_zip_path = snapshot_dir / zip_file.filename
            with open(temp_zip_path, "wb") as f:
                f.write(await zip_file.read())
            scan_res = extract_zip_snapshot(temp_zip_path, snapshot_dir / "extracted")
            temp_zip_path.unlink(missing_ok=True)
        elif github_url:
            scan_res = clone_github_snapshot(github_url, snapshot_dir / "repo")
        elif sample_name:
            scan_res = load_sample_snapshot(sample_name, snapshot_dir / "sample")
        else:
            raise HTTPException(status_code=400, detail="Must provide ZIP file, github_url, or sample_name.")
    except IntakeValidationError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to process snapshot: {str(e)}")

    snapshot = RepositorySnapshot(
        project_id=project.id,
        snapshot_path=str(snapshot_dir),
        hash_manifest=scan_res["manifest"],
        total_files=scan_res["total_files"],
        supported_files=scan_res["supported_files"],
        unsupported_files=scan_res["unsupported_files"],
        total_lines=scan_res["total_lines"],
    )
    db.add(snapshot)
    db.commit()
    db.refresh(snapshot)

    # Persist individual repository files
    for f_data in scan_res["files"]:
        rf = RepositoryFile(
            snapshot_id=snapshot.id,
            path=f_data["path"],
            language=f_data["language"],
            lines_of_code=f_data["lines_of_code"],
            sha256_hash=f_data["sha256_hash"],
            content=f_data["content"],
        )
        db.add(rf)
    db.commit()

    return snapshot


# ----------------------------------------------------
# 3. Analysis Runs
# ----------------------------------------------------
@router.post("/projects/{project_id}/analysis-runs", response_model=AnalysisRunResponse)
def trigger_analysis_run(
    project_id: str,
    snapshot_id: Optional[str] = Query(None),
    db: Session = Depends(get_db),
):
    project = db.query(Project).filter(Project.id == project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found.")

    if not snapshot_id:
        latest_snap = (
            db.query(RepositorySnapshot)
            .filter(RepositorySnapshot.project_id == project_id)
            .order_by(RepositorySnapshot.created_at.desc())
            .first()
        )
        if not latest_snap:
            raise HTTPException(status_code=400, detail="Project has no snapshots. Add code first.")
        snapshot_id = latest_snap.id

    run = AnalysisRun(
        project_id=project_id,
        snapshot_id=snapshot_id,
        status="PENDING",
        progress_pct=0,
        progress_message="Analysis queued",
    )
    db.add(run)
    db.commit()
    db.refresh(run)

    # Enqueue background task with SQLite-configured thresholds
    custom_thresholds = _load_detector_thresholds(db)
    JobQueue.enqueue_analysis(run.id, custom_thresholds=custom_thresholds)

    return run


@router.get("/analysis-runs/latest", response_model=AnalysisRunResponse)
def get_latest_analysis_run(db: Session = Depends(get_db)):
    run = (
        db.query(AnalysisRun)
        .filter(AnalysisRun.status == "COMPLETED")
        .order_by(AnalysisRun.created_at.desc())
        .first()
    )
    if not run:
        # Fallback to any run
        run = db.query(AnalysisRun).order_by(AnalysisRun.created_at.desc()).first()
    if not run:
        raise HTTPException(status_code=404, detail="No analysis runs found in database.")
    return run


@router.get("/analysis-runs/compare")
def compare_analysis_runs(
    base_run_id: str = Query(..., description="Earlier baseline run ID"),
    target_run_id: str = Query(..., description="Target subsequent run ID"),
    db: Session = Depends(get_db),
):
    base_run = db.query(AnalysisRun).filter(AnalysisRun.id == base_run_id).first()
    target_run = db.query(AnalysisRun).filter(AnalysisRun.id == target_run_id).first()

    if not base_run or not target_run:
        raise HTTPException(status_code=404, detail="One or both analysis runs could not be found.")

    base_findings = db.query(Finding).filter(Finding.run_id == base_run_id).all()
    target_findings = db.query(Finding).filter(Finding.run_id == target_run_id).all()

    # Match findings by (rule_id, file_path, line_start)
    def finding_key(f):
        return (f.rule_id, f.file_path, f.line_start)

    base_keys = {finding_key(f): f for f in base_findings}
    target_keys = {finding_key(f): f for f in target_findings}

    resolved_keys = set(base_keys.keys()) - set(target_keys.keys())
    new_keys = set(target_keys.keys()) - set(base_keys.keys())
    persisting_keys = set(base_keys.keys()) & set(target_keys.keys())

    resolved_findings = [
        {
            "id": base_keys[k].id,
            "rule_id": base_keys[k].rule_id,
            "severity": base_keys[k].severity,
            "file_path": base_keys[k].file_path,
            "line_start": base_keys[k].line_start,
            "description": base_keys[k].description,
        }
        for k in resolved_keys
    ]

    new_findings = [
        {
            "id": target_keys[k].id,
            "rule_id": target_keys[k].rule_id,
            "severity": target_keys[k].severity,
            "file_path": target_keys[k].file_path,
            "line_start": target_keys[k].line_start,
            "description": target_keys[k].description,
        }
        for k in new_keys
    ]

    score_delta = round(target_run.health_score - base_run.health_score, 1)
    debt_delta = round(target_run.tech_debt_hours - base_run.tech_debt_hours, 1)

    return {
        "base_run": {
            "id": base_run.id,
            "health_score": base_run.health_score,
            "health_grade": base_run.health_grade,
            "tech_debt_hours": base_run.tech_debt_hours,
            "total_findings": len(base_findings),
            "created_at": base_run.created_at,
        },
        "target_run": {
            "id": target_run.id,
            "health_score": target_run.health_score,
            "health_grade": target_run.health_grade,
            "tech_debt_hours": target_run.tech_debt_hours,
            "total_findings": len(target_findings),
            "created_at": target_run.created_at,
        },
        "metrics_delta": {
            "health_score_delta": score_delta,
            "tech_debt_hours_delta": debt_delta,
            "resolved_count": len(resolved_keys),
            "new_count": len(new_keys),
            "persisting_count": len(persisting_keys),
        },
        "resolved_findings": resolved_findings,
        "new_findings": new_findings,
    }


@router.get("/analysis-runs/{run_id}", response_model=AnalysisRunResponse)
def get_analysis_run(run_id: str, db: Session = Depends(get_db)):
    if run_id == "latest":
        return get_latest_analysis_run(db)
    run = db.query(AnalysisRun).filter(AnalysisRun.id == run_id).first()
    if not run:
        raise HTTPException(status_code=404, detail="Analysis run not found.")
    return run


@router.get("/analysis-runs/{run_id}/findings", response_model=list[FindingResponse])
def get_run_findings(
    run_id: str,
    severity: Optional[str] = Query(None),
    rule_id: Optional[str] = Query(None),
    file_path: Optional[str] = Query(None),
    status: Optional[str] = Query(None),
    db: Session = Depends(get_db),
):
    query = db.query(Finding).filter(Finding.run_id == run_id)
    if severity:
        query = query.filter(Finding.severity == severity.lower())
    if rule_id:
        query = query.filter(Finding.rule_id == rule_id)
    if file_path:
        query = query.filter(Finding.file_path.ilike(f"%{file_path}%"))
    if status:
        query = query.filter(Finding.status == status.upper())

    return query.order_by(Finding.priority_score.desc()).all()


# ----------------------------------------------------
# 4. Findings & Suggestions
# ----------------------------------------------------
@router.get("/findings/latest", response_model=FindingResponse)
def get_latest_finding(db: Session = Depends(get_db)):
    finding = db.query(Finding).order_by(Finding.priority_score.desc()).first()
    if not finding:
        raise HTTPException(status_code=404, detail="No findings found in database.")
    return finding


@router.get("/findings/{finding_id}", response_model=FindingResponse)
def get_finding(finding_id: str, db: Session = Depends(get_db)):
    if finding_id == "latest":
        latest = db.query(Finding).order_by(Finding.priority_score.desc()).first()
        if latest:
            return latest
    finding = db.query(Finding).filter(Finding.id == finding_id).first()
    if not finding:
        raise HTTPException(status_code=404, detail="Finding not found.")
    return finding


@router.get("/findings/{finding_id}/snippet")
def get_finding_snippet(finding_id: str, db: Session = Depends(get_db)):
    if finding_id == "latest":
        finding = db.query(Finding).order_by(Finding.priority_score.desc()).first()
    else:
        finding = db.query(Finding).filter(Finding.id == finding_id).first()
    if not finding:
        raise HTTPException(status_code=404, detail="Finding not found.")

    snapshot_id = finding.run.snapshot_id if finding.run else None
    repo_file = (
        db.query(RepositoryFile)
        .filter(RepositoryFile.snapshot_id == snapshot_id, RepositoryFile.path == finding.file_path)
        .first()
        if snapshot_id
        else None
    )

    full_content = repo_file.content if repo_file else ""
    lines = full_content.splitlines() if full_content else []

    # Get bounded excerpt around finding (+/- 10 lines)
    start_idx = max(0, finding.line_start - 8)
    end_idx = min(len(lines), finding.line_end + 8)
    bounded_snippet = "\n".join(lines[start_idx:end_idx]) if lines else f"# Source excerpt for {finding.file_path}:{finding.line_start}"

    return {
        "finding_id": finding.id,
        "file_path": finding.file_path,
        "language": finding.language,
        "line_start": finding.line_start,
        "line_end": finding.line_end,
        "bounded_snippet": bounded_snippet,
        "full_content": full_content,
    }


@router.get("/settings/ai-status")
def get_ai_status():
    has_key = bool(os.getenv("GEMINI_API_KEY", "").strip())
    return {
        "gemini_configured": has_key,
        "default_provider": "gemini" if has_key else "offline_demo",
        "active_model": "gemini-3.5-flash-lite" if has_key else "offline-templates",
        "provider_display": "Google Gemini (Live LLM Engine)" if has_key else "Offline Demo Provider",
    }


def _extract_bounded_excerpt(lines: list[str], line_start: int, line_end: int, max_lines: int = 100) -> str:
    """Extracts a bounded code excerpt around a finding without blowing LLM payload limits."""
    start_idx = max(0, line_start - 8)
    end_idx = min(len(lines), line_end + 8)
    if end_idx - start_idx > max_lines:
        end_idx = start_idx + max_lines
    return "\n".join(lines[start_idx:end_idx])


def _resolve_snapshot_root(snapshot: Optional[RepositorySnapshot]) -> Optional[Path]:
    """Resolves the working directory inside snapshot_path across sample/zip/git layouts."""
    if not snapshot or not snapshot.snapshot_path:
        return None
    base = Path(snapshot.snapshot_path)
    for sub in ("sample", "extracted", "repo"):
        candidate = base / sub
        if candidate.exists() and candidate.is_dir():
            return candidate
    return base if base.exists() else None


@router.post("/findings/{finding_id}/suggestions", response_model=SuggestionResponse)
async def create_suggestion(
    finding_id: str,
    provider: str = Query("auto"),
    beginner_mode: bool = Query(False),
    db: Session = Depends(get_db),
):
    if finding_id == "latest":
        finding = db.query(Finding).order_by(Finding.priority_score.desc()).first()
    else:
        finding = db.query(Finding).filter(Finding.id == finding_id).first()
    if not finding:
        raise HTTPException(status_code=404, detail="Finding not found.")

    snapshot_id = finding.run.snapshot_id if finding.run else None
    repo_file = (
        db.query(RepositoryFile)
        .filter(RepositoryFile.snapshot_id == snapshot_id, RepositoryFile.path == finding.file_path)
        .first()
        if snapshot_id
        else None
    )

    full_content = repo_file.content if repo_file else ""
    lines = full_content.splitlines() if full_content else []

    if lines:
        code_excerpt = _extract_bounded_excerpt(lines, finding.line_start, finding.line_end)
    else:
        code_excerpt = f"# Target excerpt for {finding.file_path}\ndef {finding.affected_symbol or 'process'}():\n    pass"

    # Redact secrets before passing to provider
    redacted_excerpt = redact_secrets_from_code(code_excerpt)

    # Resolve provider
    has_gemini = bool(os.getenv("GEMINI_API_KEY", "").strip())
    resolved_provider = "gemini" if (provider == "auto" and has_gemini) else ("offline_demo" if provider == "auto" else provider)

    if resolved_provider.lower() == "gemini":
        ai_provider = GeminiProvider()
    else:
        ai_provider = OfflineDemoProvider()

    proposal = await ai_provider.generate_proposal(
        rule_id=finding.rule_id,
        language=finding.language,
        file_path=finding.file_path,
        line_start=finding.line_start,
        line_end=finding.line_end,
        code_excerpt=redacted_excerpt,
        description=finding.description,
        evidence=finding.evidence_json or {},
        beginner_mode=beginner_mode,
    )

    # Validate patch scope to ensure it only modifies the target file
    valid_scope, scope_err = validate_patch_scope(proposal.unified_diff, finding.file_path)
    if not valid_scope:
        raise HTTPException(status_code=400, detail=f"Patch scope validation failed: {scope_err}")

    suggestion = Suggestion(
        finding_id=finding.id,
        provider=proposal.provider_used,
        title=proposal.summary,
        rationale=proposal.rationale,
        risks=proposal.risks,
        unified_diff=proposal.unified_diff,
        analogy=proposal.analogy,
        modified_code=proposal.modified_code,
        status="UNVERIFIED",
    )
    db.add(suggestion)
    db.commit()
    db.refresh(suggestion)
    return suggestion


@router.post("/suggestions/{suggestion_id}/regenerate", response_model=SuggestionResponse)
async def regenerate_suggestion(
    suggestion_id: str,
    provider: str = Query("offline_demo"),
    beginner_mode: bool = Query(False),
    db: Session = Depends(get_db),
):
    sugg = db.query(Suggestion).filter(Suggestion.id == suggestion_id).first()
    if not sugg:
        raise HTTPException(status_code=404, detail="Suggestion not found.")

    finding = sugg.finding
    snapshot_id = finding.run.snapshot_id if finding.run else None
    repo_file = (
        db.query(RepositoryFile)
        .filter(RepositoryFile.snapshot_id == snapshot_id, RepositoryFile.path == finding.file_path)
        .first()
        if snapshot_id
        else None
    )

    full_content = repo_file.content if repo_file else ""
    lines = full_content.splitlines() if full_content else []

    if lines:
        code_excerpt = _extract_bounded_excerpt(lines, finding.line_start, finding.line_end)
    else:
        code_excerpt = f"# Target excerpt for {finding.file_path}\ndef {finding.affected_symbol or 'process'}():\n    pass"

    redacted_excerpt = redact_secrets_from_code(code_excerpt)

    if provider.lower() == "gemini":
        ai_provider = GeminiProvider()
    else:
        ai_provider = OfflineDemoProvider()

    proposal = await ai_provider.generate_proposal(
        rule_id=finding.rule_id,
        language=finding.language,
        file_path=finding.file_path,
        line_start=finding.line_start,
        line_end=finding.line_end,
        code_excerpt=redacted_excerpt,
        description=finding.description,
        evidence=finding.evidence_json or {},
        beginner_mode=beginner_mode,
    )

    valid_scope, scope_err = validate_patch_scope(proposal.unified_diff, finding.file_path)
    if not valid_scope:
        raise HTTPException(status_code=400, detail=f"Patch scope validation failed: {scope_err}")

    sugg.provider = proposal.provider_used
    sugg.title = proposal.summary
    sugg.rationale = proposal.rationale
    sugg.risks = proposal.risks
    sugg.unified_diff = proposal.unified_diff
    sugg.analogy = proposal.analogy
    sugg.modified_code = proposal.modified_code
    sugg.status = "UNVERIFIED"

    db.commit()
    db.refresh(sugg)
    return sugg


@router.get("/suggestions/{suggestion_id}", response_model=SuggestionResponse)
def get_suggestion(suggestion_id: str, db: Session = Depends(get_db)):
    sugg = db.query(Suggestion).filter(Suggestion.id == suggestion_id).first()
    if not sugg:
        raise HTTPException(status_code=404, detail="Suggestion not found.")
    return sugg


@router.post("/suggestions/{suggestion_id}/decision", response_model=SuggestionResponse)
def record_decision(suggestion_id: str, req: DecisionRequest, db: Session = Depends(get_db)):
    sugg = db.query(Suggestion).filter(Suggestion.id == suggestion_id).first()
    if not sugg:
        raise HTTPException(status_code=404, detail="Suggestion not found.")

    status_map = {"ACCEPT": "ACCEPTED", "REJECT": "REJECTED", "DEFER": "DEFERRED"}
    decision = req.decision.upper()
    if decision not in status_map:
        raise HTTPException(status_code=400, detail=f"Invalid decision. Must be one of {set(status_map.keys())}")

    mapped_status = status_map[decision]
    sugg.status = mapped_status
    sugg.finding.status = mapped_status

    if decision == "ACCEPT":
        # Create backup and apply patch if working file exists
        snapshot_root = _resolve_snapshot_root(sugg.finding.run.snapshot if sugg.finding.run else None)
        if snapshot_root:
            target_path = snapshot_root / sugg.finding.file_path
            if target_path.exists() and sugg.modified_code:
                backup_file_for_finding(sugg.finding.id, target_path)
                apply_patch_to_file(target_path, sugg.modified_code)

    # Audit log
    audit = AuditEvent(
        project_id=sugg.finding.run.project_id if sugg.finding.run else None,
        action=f"SUGGESTION_{decision}",
        actor=req.actor,
        details_json={
            "suggestion_id": sugg.id,
            "finding_id": sugg.finding.id,
            "rule_id": sugg.finding.rule_id,
            "comment": req.comment,
        },
    )
    db.add(audit)
    db.commit()
    db.refresh(sugg)
    return sugg


@router.post("/suggestions/{suggestion_id}/undo", response_model=SuggestionResponse)
def undo_decision(suggestion_id: str, db: Session = Depends(get_db)):
    sugg = db.query(Suggestion).filter(Suggestion.id == suggestion_id).first()
    if not sugg:
        raise HTTPException(status_code=404, detail="Suggestion not found.")

    # Restore from backup snapshot if exists
    snapshot_root = _resolve_snapshot_root(sugg.finding.run.snapshot if sugg.finding.run else None)
    if snapshot_root:
        target_path = snapshot_root / sugg.finding.file_path
        if target_path.exists():
            restore_file_from_backup(sugg.finding.id, target_path)

    sugg.status = "UNVERIFIED"
    sugg.finding.status = "OPEN"

    audit = AuditEvent(
        project_id=sugg.finding.run.project_id if sugg.finding.run else None,
        action="SUGGESTION_UNDO",
        actor="developer",
        details_json={"suggestion_id": sugg.id, "finding_id": sugg.finding.id},
    )
    db.add(audit)
    db.commit()
    db.refresh(sugg)
    return sugg


@router.post("/suggestions/{suggestion_id}/validations", response_model=ValidationResponse)
def run_validation(suggestion_id: str, db: Session = Depends(get_db)):
    sugg = db.query(Suggestion).filter(Suggestion.id == suggestion_id).first()
    if not sugg:
        raise HTTPException(status_code=404, detail="Suggestion not found.")

    # Determine code content to validate
    finding = sugg.finding
    snapshot_path = _resolve_snapshot_root(finding.run.snapshot if finding.run else None)

    code_to_validate = sugg.modified_code
    if not code_to_validate and snapshot_path:
        target_file = snapshot_path / finding.file_path
        if target_file.exists():
            code_to_validate = target_file.read_text(encoding="utf-8")

    if not code_to_validate:
        raise HTTPException(status_code=400, detail="No code candidate or snapshot file available to validate.")

    cfg = _get_or_init_settings(db)
    # Execute isolated sandboxed validation
    val_out = run_sandboxed_validation(
        file_content=code_to_validate,
        file_name=Path(finding.file_path).name,
        language=finding.language,
        repo_directory=snapshot_path,
        timeout_seconds=cfg.sandbox_timeout_sec or 10,
    )

    val = ValidationResult(
        suggestion_id=sugg.id,
        syntax_check=val_out["syntax_check"],
        test_check=val_out["test_check"],
        linter_check=val_out["linter_check"],
        outcome=val_out["outcome"],
        details=val_out["details"],
    )
    db.add(val)
    db.commit()
    db.refresh(val)
    return val


@router.get("/validations/{val_id}", response_model=ValidationResponse)
def get_validation(val_id: str, db: Session = Depends(get_db)):
    val = db.query(ValidationResult).filter(ValidationResult.id == val_id).first()
    if not val:
        raise HTTPException(status_code=404, detail="Validation result not found.")
    return val


# ----------------------------------------------------
# 5. Quick Scan (Snippet without project)
# ----------------------------------------------------
@router.post("/quick-scan", response_model=QuickScanResponse)
def quick_scan(req: QuickScanRequest, db: Session = Depends(get_db)):
    code = req.code
    lang = req.language.lower()
    total_lines = len(code.splitlines())

    if lang == "python":
        parsed = parse_python_source(code, "snippet.py")
    else:
        parsed = parse_javascript_source(code, "snippet.js")

    analysis_context = {
        "parsed_files": [parsed],
        "duplicates": [],
        "coupling": {},
        "total_lines": total_lines,
    }

    registry = DetectorRegistry(custom_thresholds=_load_detector_thresholds(db))
    drafts = registry.run_all(analysis_context)
    ranked = score_and_rank_findings(drafts)
    health, grade = calculate_code_health_score(ranked, total_lines)
    quick_wins = extract_top_quick_wins(ranked, limit=5)

    def to_finding_resp(d, idx):
        return FindingResponse(
            id=f"qs-{idx}",
            run_id="quick-scan",
            rule_id=d.rule_id,
            language=d.language,
            severity=d.severity,
            confidence=d.confidence,
            file_path=d.file_path,
            line_start=d.line_start,
            line_end=d.line_end,
            affected_symbol=d.affected_symbol,
            description=d.description,
            evidence_json=d.evidence_json,
            priority_score=d.priority_score,
            remediation_advice=d.remediation_advice,
            status="OPEN",
        )

    findings_res = [to_finding_resp(d, i) for i, d in enumerate(ranked)]
    quick_res = [to_finding_resp(d, i) for i, d in enumerate(quick_wins)]

    return QuickScanResponse(
        language=lang,
        total_lines=total_lines,
        health_score=health,
        health_grade=grade,
        findings=findings_res,
        quick_wins=quick_res,
    )


# ----------------------------------------------------
# 6. History, Comparison & Reports
# ----------------------------------------------------
@router.get("/projects/{project_id}/history", response_model=list[AnalysisRunResponse])
def get_project_history(project_id: str, db: Session = Depends(get_db)):
    return (
        db.query(AnalysisRun)
        .filter(AnalysisRun.project_id == project_id)
        .order_by(AnalysisRun.created_at.desc())
        .all()
    )


@router.get("/analysis-runs/{run_id}/report")
def get_run_report(
    run_id: str,
    format: str = Query("json", pattern="^(json|csv|html)$"),
    db: Session = Depends(get_db),
):
    run = db.query(AnalysisRun).filter(AnalysisRun.id == run_id).first()
    if not run:
        raise HTTPException(status_code=404, detail="Analysis run not found.")

    project = run.project if run else None
    findings = db.query(Finding).filter(Finding.run_id == run.id).all()
    findings_dicts = [
        {
            "rule_id": f.rule_id,
            "severity": f.severity,
            "confidence": f.confidence,
            "file_path": f.file_path,
            "line_start": f.line_start,
            "line_end": f.line_end,
            "affected_symbol": f.affected_symbol,
            "description": f.description,
            "priority_score": f.priority_score,
            "remediation_advice": f.remediation_advice,
            "status": f.status,
        }
        for f in findings
    ]

    run_data = {
        "project": {"id": project.id if project else "standalone", "name": project.name if project else "Codebase Scan"},
        "run_id": run.id,
        "health_score": run.health_score,
        "health_grade": run.health_grade,
        "tech_debt_hours": run.tech_debt_hours,
        "findings": findings_dicts,
        "summary": run.summary or {},
        "completed_at": run.completed_at or run.created_at,
    }

    if format == "csv":
        csv_content = export_csv_report(findings_dicts)
        return Response(
            content=csv_content,
            media_type="text/csv",
            headers={"Content-Disposition": f"attachment; filename=refactormind-run-{run.id[:8]}.csv"},
        )
    elif format == "html":
        html_content = export_html_report(run_data)
        return Response(content=html_content, media_type="text/html")
    else:
        return run_data


@router.get("/projects/{project_id}/reports/latest")
def get_latest_report(
    project_id: str,
    format: str = Query("json", pattern="^(json|csv|html)$"),
    db: Session = Depends(get_db),
):
    project = db.query(Project).filter(Project.id == project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found.")

    latest_run = (
        db.query(AnalysisRun)
        .filter(AnalysisRun.project_id == project_id, AnalysisRun.status == "COMPLETED")
        .order_by(AnalysisRun.completed_at.desc())
        .first()
    )
    if not latest_run:
        raise HTTPException(status_code=404, detail="No completed analysis runs found for this project.")

    findings = db.query(Finding).filter(Finding.run_id == latest_run.id).all()
    findings_dicts = [
        {
            "rule_id": f.rule_id,
            "severity": f.severity,
            "confidence": f.confidence,
            "file_path": f.file_path,
            "line_start": f.line_start,
            "line_end": f.line_end,
            "affected_symbol": f.affected_symbol,
            "description": f.description,
            "priority_score": f.priority_score,
            "remediation_advice": f.remediation_advice,
        }
        for f in findings
    ]

    run_data = {
        "project": {"id": project.id, "name": project.name},
        "run_id": latest_run.id,
        "health_score": latest_run.health_score,
        "health_grade": latest_run.health_grade,
        "tech_debt_hours": latest_run.tech_debt_hours,
        "findings": findings_dicts,
        "completed_at": latest_run.completed_at,
    }

    if format == "csv":
        csv_content = export_csv_report(findings_dicts)
        return Response(content=csv_content, media_type="text/csv", headers={"Content-Disposition": "attachment; filename=report.csv"})
    elif format == "html":
        html_content = export_html_report(run_data)
        return Response(content=html_content, media_type="text/html")
    else:
        return run_data


@router.get("/audit", response_model=list[AuditEventResponse])
def get_audit_trail(db: Session = Depends(get_db)):
    return db.query(AuditEvent).order_by(AuditEvent.timestamp.desc()).limit(100).all()


# ----------------------------------------------------
# 7. SQLite Engine Settings, Sample Catalog & Knowledge Base
# ----------------------------------------------------
def _get_or_init_settings(db: Session) -> AppSetting:
    cfg = db.query(AppSetting).filter(AppSetting.id == "default").first()
    if not cfg:
        seed_reference_data_only(db)
        cfg = db.query(AppSetting).filter(AppSetting.id == "default").first()
    return cfg


def _load_detector_thresholds(db: Session) -> dict[str, dict[str, int]]:
    cfg = _get_or_init_settings(db)
    return {
        "LONG_METHOD": {"loc_threshold": cfg.max_lines_method},
        "DEEP_NESTING": {"nesting_threshold": cfg.max_nesting_depth},
        "EXCESSIVE_COUPLING": {"coupling_threshold": cfg.max_coupling},
        "LONG_PARAMETER_LIST": {"param_threshold": cfg.max_parameters},
    }


@router.get("/settings", response_model=EngineSettingsSchema)
def get_engine_settings(db: Session = Depends(get_db)):
    return _get_or_init_settings(db)


@router.put("/settings", response_model=EngineSettingsSchema)
def update_engine_settings(payload: EngineSettingsSchema, db: Session = Depends(get_db)):
    cfg = _get_or_init_settings(db)
    cfg.ai_provider = payload.ai_provider
    cfg.beginner_mode = payload.beginner_mode
    cfg.max_lines_method = payload.max_lines_method
    cfg.max_complexity = payload.max_complexity
    cfg.max_nesting_depth = payload.max_nesting_depth
    cfg.max_parameters = payload.max_parameters
    cfg.max_coupling = payload.max_coupling
    cfg.sandbox_timeout_sec = payload.sandbox_timeout_sec
    cfg.exclusions = payload.exclusions
    db.commit()
    db.refresh(cfg)
    return cfg


@router.post("/settings/reset", response_model=EngineSettingsSchema)
def reset_engine_settings(db: Session = Depends(get_db)):
    cfg = _get_or_init_settings(db)
    has_gemini = bool(os.getenv("GEMINI_API_KEY", "").strip())
    cfg.ai_provider = "gemini" if has_gemini else "offline_demo"
    cfg.beginner_mode = True
    cfg.max_lines_method = 50
    cfg.max_complexity = 10
    cfg.max_nesting_depth = 3
    cfg.max_parameters = 5
    cfg.max_coupling = 10
    cfg.sandbox_timeout_sec = 10
    cfg.exclusions = list(DEFAULT_EXCLUSIONS)
    db.commit()
    db.refresh(cfg)
    return cfg


@router.get("/samples", response_model=list[SampleBenchmarkResponse])
def list_sample_benchmarks(db: Session = Depends(get_db)):
    if db.query(SampleBenchmark).count() == 0:
        seed_reference_data_only(db)
    return db.query(SampleBenchmark).order_by(SampleBenchmark.sample_key.desc()).all()


@router.get("/knowledge/anti-patterns", response_model=list[AntiPatternGuideResponse])
def list_anti_patterns(db: Session = Depends(get_db)):
    if db.query(AntiPatternGuide).count() == 0:
        seed_reference_data_only(db)
    return db.query(AntiPatternGuide).order_by(AntiPatternGuide.display_order.asc()).all()


@router.get("/knowledge/glossary", response_model=list[GlossaryTermResponse])
def list_glossary_terms(db: Session = Depends(get_db)):
    if db.query(GlossaryTerm).count() == 0:
        seed_reference_data_only(db)
    return db.query(GlossaryTerm).order_by(GlossaryTerm.term.asc()).all()


@router.get("/knowledge/architecture", response_model=ArchitectureSpecResponse)
def get_architecture_spec(db: Session = Depends(get_db)):
    if db.query(PipelineStageDoc).count() == 0 or db.query(VivaQuestion).count() == 0:
        seed_reference_data_only(db)
    stages = db.query(PipelineStageDoc).order_by(PipelineStageDoc.id.asc()).all()
    viva = db.query(VivaQuestion).order_by(VivaQuestion.display_order.asc()).all()
    return ArchitectureSpecResponse(stages=stages, viva_questions=viva)

