"""
Code duplication detector using token-window / line-hash shingling.
"""

import hashlib
import re
from typing import Any
from backend.app.core.config import settings


def normalize_line(line: str) -> str:
    """Strips comments and whitespace for canonical matching."""
    stripped = re.sub(r"#[^\n]*", "", line)  # Python comments
    stripped = re.sub(r"\/\/[^\n]*", "", stripped)  # JS comments
    return "".join(stripped.split())


def hash_block(lines: list[str]) -> str:
    h = hashlib.md5()
    h.update("".join(lines).encode("utf-8"))
    return h.hexdigest()


def find_code_duplicates(
    files: list[dict[str, str]],
    min_lines: int = settings.DUPLICATE_CODE_MIN_LINES,
) -> list[dict[str, Any]]:
    """
    Finds duplicated code blocks across repository files.
    `files` is a list of dicts with keys 'path' and 'content'.
    """
    # Map from block hash -> list of occurrences (file_path, line_start, line_end)
    hash_map: dict[str, list[dict[str, Any]]] = {}

    for file_info in files:
        path = file_info["path"]
        content = file_info.get("content", "")
        raw_lines = content.splitlines()

        normalized_lines = [normalize_line(line) for line in raw_lines]

        if len(raw_lines) < min_lines:
            continue

        for i in range(len(raw_lines) - min_lines + 1):
            window = normalized_lines[i : i + min_lines]
            # Ignore windows that are mostly empty
            if sum(len(w) for w in window) < 15:
                continue

            h = hash_block(window)
            entry = {
                "file": path,
                "line_start": i + 1,
                "line_end": i + min_lines,
                "preview": "\n".join(raw_lines[i : i + min_lines]),
            }

            if h not in hash_map:
                hash_map[h] = []
            
            # Avoid self-overlapping blocks in the same file
            last_entry = hash_map[h][-1] if hash_map[h] else None
            if last_entry and last_entry["file"] == path and abs(entry["line_start"] - last_entry["line_start"]) < min_lines:
                continue

            hash_map[h].append(entry)

    # Filter to hashes with >= 2 occurrences
    duplicates = []
    for h, occurrences in hash_map.items():
        if len(occurrences) >= 2:
            duplicates.append({
                "hash": h,
                "occurrences": occurrences,
                "lines_count": min_lines,
            })

    return duplicates

