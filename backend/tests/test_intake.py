"""
Security and validation tests for intake pipelines (ZIP, GitHub URLs, Manifests).
"""

import io
import zipfile
from pathlib import Path
import pytest
from backend.app.services.intake.validators import (
    validate_zip_file,
    validate_github_url,
    IntakeValidationError,
)
from backend.app.services.intake.scanner import scan_directory


def test_intake_blocks_path_traversal_in_zip(tmp_path: Path):
    """Zip Slip security vulnerability prevention."""
    malicious_zip = tmp_path / "slip.zip"
    with zipfile.ZipFile(malicious_zip, "w") as zf:
        zf.writestr("../../etc/passwd", "root:x:0:0:")

    with pytest.raises(IntakeValidationError) as exc:
        validate_zip_file(malicious_zip)
    assert "path traversal" in str(exc.value).lower()


def test_intake_blocks_corrupted_zip(tmp_path: Path):
    """Corrupted archive detection."""
    corrupted_zip = tmp_path / "corrupt.zip"
    corrupted_zip.write_bytes(b"PK\x03\x04not-a-valid-zip-content-random-bytes")

    with pytest.raises(IntakeValidationError) as exc:
        validate_zip_file(corrupted_zip)
    assert "not a valid zip" in str(exc.value).lower()


def test_intake_blocks_empty_archive(tmp_path: Path):
    """Empty ZIP detection."""
    empty_zip = tmp_path / "empty.zip"
    with zipfile.ZipFile(empty_zip, "w") as zf:
        pass  # create completely empty archive

    with pytest.raises(IntakeValidationError) as exc:
        validate_zip_file(empty_zip)
    assert "empty" in str(exc.value).lower()


def test_intake_empty_directory_scan(tmp_path: Path):
    """Empty repository scan rejection."""
    empty_dir = tmp_path / "empty_repo"
    empty_dir.mkdir()

    with pytest.raises(IntakeValidationError) as exc:
        scan_directory(empty_dir)
    assert "no valid source files" in str(exc.value).lower()


def test_github_url_validation():
    """GitHub URL safety filter."""
    valid_url = "https://github.com/torvalds/linux"
    assert validate_github_url(valid_url) == valid_url

    with pytest.raises(IntakeValidationError):
        validate_github_url("http://insecure-site.com/malicious/repo")

    with pytest.raises(IntakeValidationError):
        validate_github_url("https://github.com/foo/bar; rm -rf /")

