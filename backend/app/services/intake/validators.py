"""
Security validators for intake payloads (ZIP, GitHub URLs, Snippets).
"""

import os
import re
import zipfile
from pathlib import Path
from backend.app.core.config import settings


class IntakeValidationError(Exception):
    """Raised when an intake payload violates safety or format constraints."""
    pass


def validate_zip_file(zip_path: Path) -> None:
    """
    Validates a ZIP file against:
    - Corrupted archive structure
    - Path traversal attacks (Zip Slip)
    - Zip bomb (excessive uncompressed size or compression ratio)
    """
    if not zipfile.is_zipfile(zip_path):
        raise IntakeValidationError("Uploaded file is not a valid ZIP archive or is corrupted.")

    total_uncompressed_size = 0
    file_count = 0

    with zipfile.ZipFile(zip_path, "r") as zf:
        for member in zf.infolist():
            file_count += 1
            if file_count > settings.MAX_REPO_FILES:
                raise IntakeValidationError(f"ZIP archive contains too many files (max {settings.MAX_REPO_FILES}).")

            # Check Zip Slip / Path Traversal
            filename = member.filename
            if filename.startswith("/") or filename.startswith("\\") or ".." in filename.split("/") or ".." in filename.split("\\"):
                raise IntakeValidationError(f"Path traversal detected in archive entry: '{filename}'. Upload rejected.")

            # Resolve test path safely
            target_path = Path("/safe/dummy") / filename
            if not str(target_path.resolve()).startswith(str(Path("/safe/dummy").resolve())):
                raise IntakeValidationError(f"Security violation: path traversal detected for '{filename}'.")

            total_uncompressed_size += member.file_size
            if total_uncompressed_size > settings.MAX_UPLOAD_SIZE_BYTES * 2:
                raise IntakeValidationError("Decompression bomb protection triggered: extracted size exceeds safety limit.")

    if file_count == 0:
        raise IntakeValidationError("ZIP archive is empty.")


def validate_github_url(url: str) -> str:
    """
    Validates that a public GitHub URL is safe and well-formed.
    """
    pattern = r"^https:\/\/github\.com\/[a-zA-Z0-9_\-\.]+\/[a-zA-Z0-9_\-\.]+(\.git)?$"
    cleaned = url.strip()
    if not re.match(pattern, cleaned):
        raise IntakeValidationError("Invalid GitHub repository URL. Must match 'https://github.com/owner/repo'.")
    return cleaned

