"""
File discovery, extraction, and snapshot manifest generation.
"""

import hashlib
import os
import shutil
import subprocess
import zipfile
from pathlib import Path
from typing import Any
from backend.app.core.config import settings, WORKSPACE_ROOT
from backend.app.services.intake.validators import validate_zip_file, validate_github_url, IntakeValidationError

IGNORED_DIRS = {
    ".git",
    "node_modules",
    "venv",
    ".venv",
    "env",
    "__pycache__",
    "dist",
    "build",
    ".idea",
    ".vscode",
    ".pytest_cache",
    ".agent",
}

BINARY_EXTENSIONS = {
    ".png", ".jpg", ".jpeg", ".gif", ".ico", ".svg",
    ".exe", ".dll", ".so", ".dylib", ".bin",
    ".zip", ".tar", ".gz", ".7z",
    ".pyc", ".pyo", ".pyd",
    ".pdf", ".docx", ".xlsx",
    ".woff", ".woff2", ".ttf", ".eot",
}

SUPPORTED_EXTENSIONS = {
    ".py": "python",
    ".js": "javascript",
    ".jsx": "javascript",
    ".ts": "typescript",
    ".tsx": "typescript",
}


def compute_file_sha256(filepath: Path) -> str:
    h = hashlib.sha256()
    with open(filepath, "rb") as f:
        while chunk := f.read(65536):
            h.update(chunk)
    return h.hexdigest()


def scan_directory(base_dir: Path) -> dict[str, Any]:
    """
    Recursively scans a directory, skipping ignored trees and binaries,
    and returns a manifest with supported and unsupported file metrics.
    """
    manifest: dict[str, str] = {}
    files_list: list[dict[str, Any]] = []
    total_files = 0
    supported_files = 0
    unsupported_files = 0
    total_lines = 0

    for root, dirs, files in os.walk(base_dir):
        # Modify dirs in-place to prune ignored directories
        dirs[:] = [d for d in dirs if d not in IGNORED_DIRS]

        for file in files:
            file_path = Path(root) / file
            rel_path = file_path.relative_to(base_dir).as_posix()
            ext = file_path.suffix.lower()

            if ext in BINARY_EXTENSIONS:
                continue

            total_files += 1

            if total_files > settings.MAX_REPO_FILES:
                raise IntakeValidationError(f"Repository exceeds maximum allowed files ({settings.MAX_REPO_FILES}).")

            if file_path.stat().st_size > settings.MAX_FILE_SIZE_BYTES:
                unsupported_files += 1
                continue

            # Determine language
            language = SUPPORTED_EXTENSIONS.get(ext, "unsupported")
            is_supported = language != "unsupported"

            if is_supported:
                supported_files += 1
            else:
                unsupported_files += 1

            # Compute hash and read text lines
            try:
                content = file_path.read_text(encoding="utf-8", errors="replace")
                lines_count = len(content.splitlines())
                total_lines += lines_count
            except Exception:
                content = ""
                lines_count = 0

            sha256 = compute_file_sha256(file_path)
            manifest[rel_path] = sha256

            files_list.append({
                "path": rel_path,
                "language": language,
                "lines_of_code": lines_count,
                "sha256_hash": sha256,
                "content": content,
            })

    if total_files == 0:
        raise IntakeValidationError("Repository contains no valid source files.")

    return {
        "manifest": manifest,
        "files": files_list,
        "total_files": total_files,
        "supported_files": supported_files,
        "unsupported_files": unsupported_files,
        "total_lines": total_lines,
    }


def extract_zip_snapshot(zip_path: Path, target_dir: Path) -> dict[str, Any]:
    """Safely validates and extracts a zip archive into target_dir."""
    validate_zip_file(zip_path)
    target_dir.mkdir(parents=True, exist_ok=True)
    with zipfile.ZipFile(zip_path, "r") as zf:
        zf.extractall(target_dir)
    return scan_directory(target_dir)


def clone_github_snapshot(repo_url: str, target_dir: Path) -> dict[str, Any]:
    """Performs shallow clone of public GitHub repo with timeouts."""
    valid_url = validate_github_url(repo_url)
    target_dir.mkdir(parents=True, exist_ok=True)
    
    # Run shallow git clone
    cmd = ["git", "clone", "--depth", "1", valid_url, str(target_dir)]
    try:
        res = subprocess.run(cmd, stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True, timeout=60)
        if res.returncode != 0:
            raise IntakeValidationError(f"Git clone failed: {res.stderr.strip()}")
    except subprocess.TimeoutExpired:
        raise IntakeValidationError("Git clone timed out after 60 seconds.")
    except Exception as e:
        raise IntakeValidationError(f"Could not clone repository: {str(e)}")

    return scan_directory(target_dir)


def create_snippet_snapshot(code: str, language: str, filename: str, target_dir: Path) -> dict[str, Any]:
    """Creates a single-file snapshot for Quick Scan."""
    target_dir.mkdir(parents=True, exist_ok=True)
    ext_map = {"python": ".py", "javascript": ".js", "typescript": ".ts"}
    ext = ext_map.get(language.lower(), ".py")
    if not filename.endswith(ext):
        filename = f"{filename}{ext}"

    file_path = target_dir / filename
    file_path.write_text(code, encoding="utf-8")
    return scan_directory(target_dir)


def load_sample_snapshot(sample_name: str, target_dir: Path) -> dict[str, Any]:
    """Copies a pre-built sample project (legacy_shop_py or legacy_cart_js) into a snapshot."""
    samples_dir = WORKSPACE_ROOT / "samples"
    source_dir = samples_dir / sample_name
    if not source_dir.exists() or not source_dir.is_dir():
        # Fallback relative to current working dir
        source_dir = Path("samples") / sample_name
    if not source_dir.exists() or not source_dir.is_dir():
        raise IntakeValidationError(f"Sample project '{sample_name}' not found.")

    target_dir.mkdir(parents=True, exist_ok=True)
    # Copy sample files
    for item in source_dir.iterdir():
        if item.is_dir():
            shutil.copytree(item, target_dir / item.name, dirs_exist_ok=True)
        else:
            shutil.copy2(item, target_dir / item.name)

    return scan_directory(target_dir)

