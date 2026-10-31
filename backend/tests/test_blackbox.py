"""
Automated Black-Box test cases BB-01 to BB-10 mapped from the project report specification.
"""

from pathlib import Path
from fastapi.testclient import TestClient
import pytest
from backend.app.main import app
from backend.app.core.database import SessionLocal, init_db
from backend.app.models import Project, RepositorySnapshot, AnalysisRun, Finding
from backend.app.services.queue import run_analysis_pipeline_sync

client = TestClient(app)


@pytest.fixture(autouse=True)
def setup_database():
    init_db()
    yield


# BB-01: Valid Python repository scan
def test_bb_01_python_repository_scan():
    # Create project
    res = client.post("/api/projects", json={"name": "BB-01 Python Project", "source_type": "sample"})
    assert res.status_code == 200
    project_id = res.json()["id"]

    # Create sample snapshot
    snap_res = client.post(f"/api/projects/{project_id}/snapshots", data={"sample_name": "legacy_shop_py"})
    assert snap_res.status_code == 200
    snapshot_id = snap_res.json()["id"]
    assert snap_res.json()["supported_files"] >= 1

    # Trigger analysis run
    run_res = client.post(f"/api/projects/{project_id}/analysis-runs?snapshot_id={snapshot_id}")
    assert run_res.status_code == 200
    run_id = run_res.json()["id"]

    # Run pipeline synchronously for test
    run_analysis_pipeline_sync(run_id)

    # Inspect results
    run_status = client.get(f"/api/analysis-runs/{run_id}").json()
    assert run_status["status"] == "COMPLETED"
    assert run_status["health_score"] < 100.0  # Smells detected in legacy shop

    findings = client.get(f"/api/analysis-runs/{run_id}/findings").json()
    assert len(findings) > 0
    # Every finding must have a valid confidence label
    for f in findings:
        assert f["confidence"] in ("Measured", "Heuristic")


# BB-02: Valid JS/TS repository scan
def test_bb_02_javascript_repository_scan():
    res = client.post("/api/projects", json={"name": "BB-02 JS Project", "source_type": "sample"})
    project_id = res.json()["id"]

    snap_res = client.post(f"/api/projects/{project_id}/snapshots", data={"sample_name": "legacy_cart_js"})
    assert snap_res.status_code == 200
    run_res = client.post(f"/api/projects/{project_id}/analysis-runs")
    run_id = run_res.json()["id"]

    run_analysis_pipeline_sync(run_id)

    run_status = client.get(f"/api/analysis-runs/{run_id}").json()
    assert run_status["status"] == "COMPLETED"
    findings = client.get(f"/api/analysis-runs/{run_id}/findings").json()
    assert len(findings) > 0


# BB-03: Quick snippet scan without project creation
def test_bb_03_quick_scan_snippet():
    code = """
def process_data(a, b, c, d, e, f):
    # Magic numbers and broad except
    factor = 42.5 * 86400
    try:
        if a and b and c and d:
            print("nested logic")
    except:
        pass
"""
    res = client.post("/api/quick-scan", json={"code": code, "language": "python"})
    assert res.status_code == 200
    data = res.json()
    assert data["language"] == "python"
    assert len(data["findings"]) >= 3  # Long param, magic number, broad except, complex cond
    rules = [f["rule_id"] for f in data["findings"]]
    assert "LONG_PARAMETER_LIST" in rules
    assert "BROAD_EXCEPT" in rules


# BB-04: ZIP upload with directory traversal blocked
def test_bb_04_zip_path_traversal_blocked(tmp_path: Path):
    import zipfile
    mal_zip = tmp_path / "slip_test.zip"
    with zipfile.ZipFile(mal_zip, "w") as zf:
        zf.writestr("../../etc/shadow", "admin:xyz")

    res = client.post("/api/projects", json={"name": "BB-04 Traversal", "source_type": "zip"})
    proj_id = res.json()["id"]

    with open(mal_zip, "rb") as f:
        upload_res = client.post(f"/api/projects/{proj_id}/snapshots", files={"zip_file": ("test.zip", f, "application/zip")})

    assert upload_res.status_code == 400
    assert "path traversal" in upload_res.json()["detail"].lower()


# BB-05: Empty repository handling
def test_bb_05_empty_repository_handled(tmp_path: Path):
    import zipfile
    empty_zip = tmp_path / "empty_test.zip"
    with zipfile.ZipFile(empty_zip, "w") as zf:
        pass

    res = client.post("/api/projects", json={"name": "BB-05 Empty", "source_type": "zip"})
    proj_id = res.json()["id"]

    with open(empty_zip, "rb") as f:
        upload_res = client.post(f"/api/projects/{proj_id}/snapshots", files={"zip_file": ("empty.zip", f, "application/zip")})

    assert upload_res.status_code == 400
    assert "empty" in upload_res.json()["detail"].lower()


# BB-06: Corrupted ZIP archive handling
def test_bb_06_corrupted_zip_handled(tmp_path: Path):
    corrupt = tmp_path / "corrupt.zip"
    corrupt.write_bytes(b"garbage not a zip file data")

    res = client.post("/api/projects", json={"name": "BB-06 Corrupt", "source_type": "zip"})
    proj_id = res.json()["id"]

    with open(corrupt, "rb") as f:
        upload_res = client.post(f"/api/projects/{proj_id}/snapshots", files={"zip_file": ("corrupt.zip", f, "application/zip")})

    assert upload_res.status_code == 400
    assert "not a valid zip" in upload_res.json()["detail"].lower()


# BB-07: Secret masking in findings
def test_bb_07_secret_masking():
    code = 'AWS_SECRET_KEY = "AKIA1234567890ABCDEF"'
    res = client.post("/api/quick-scan", json={"code": code, "language": "python"})
    assert res.status_code == 200
    secrets = [f for f in res.json()["findings"] if f["rule_id"] == "HARDCODED_SECRET"]
    assert len(secrets) >= 1
    # Check that plain value is not leaked
    masked_val = secrets[0]["evidence_json"]["masked_value"]
    assert "***" in masked_val


# BB-08: Progress polling state transitions
def test_bb_08_progress_state_transitions():
    res = client.post("/api/projects", json={"name": "BB-08 State Check", "source_type": "sample"})
    proj_id = res.json()["id"]
    client.post(f"/api/projects/{proj_id}/snapshots", data={"sample_name": "legacy_shop_py"})
    run_res = client.post(f"/api/projects/{proj_id}/analysis-runs")
    run_id = run_res.json()["id"]

    initial = client.get(f"/api/analysis-runs/{run_id}").json()
    assert initial["status"] in ("PENDING", "RUNNING")

    # Complete pipeline
    run_analysis_pipeline_sync(run_id)

    completed = client.get(f"/api/analysis-runs/{run_id}").json()
    assert completed["status"] == "COMPLETED"
    assert completed["progress_pct"] == 100


# BB-09: Filtering findings by severity, rule, and file
def test_bb_09_filtering_findings():
    res = client.post("/api/projects", json={"name": "BB-09 Filter", "source_type": "sample"})
    proj_id = res.json()["id"]
    client.post(f"/api/projects/{proj_id}/snapshots", data={"sample_name": "legacy_shop_py"})
    run_id = client.post(f"/api/projects/{proj_id}/analysis-runs").json()["id"]
    run_analysis_pipeline_sync(run_id)

    # Filter by severity
    crit_findings = client.get(f"/api/analysis-runs/{run_id}/findings?severity=critical").json()
    for f in crit_findings:
        assert f["severity"] == "critical"

    # Filter by rule
    gm_findings = client.get(f"/api/analysis-runs/{run_id}/findings?rule_id=GOD_CLASS").json()
    for f in gm_findings:
        assert f["rule_id"] == "GOD_CLASS"


# BB-10: Report exports in JSON, CSV, and HTML formats
def test_bb_10_report_exports():
    res = client.post("/api/projects", json={"name": "BB-10 Export", "source_type": "sample"})
    proj_id = res.json()["id"]
    client.post(f"/api/projects/{proj_id}/snapshots", data={"sample_name": "legacy_shop_py"})
    run_id = client.post(f"/api/projects/{proj_id}/analysis-runs").json()["id"]
    run_analysis_pipeline_sync(run_id)

    # 1. JSON
    json_rep = client.get(f"/api/projects/{proj_id}/reports/latest?format=json")
    assert json_rep.status_code == 200
    assert "health_score" in json_rep.json()

    # 2. CSV
    csv_rep = client.get(f"/api/projects/{proj_id}/reports/latest?format=csv")
    assert csv_rep.status_code == 200
    assert "Rule ID,Severity,Confidence" in csv_rep.text

    # 3. HTML
    html_rep = client.get(f"/api/projects/{proj_id}/reports/latest?format=html")
    assert html_rep.status_code == 200
    assert "<!DOCTYPE html>" in html_rep.text
    assert "RefactorMind AI" in html_rep.text

