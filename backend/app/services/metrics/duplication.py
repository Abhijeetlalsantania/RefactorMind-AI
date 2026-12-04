"""
Code duplication detector using token-window / line-hash shingling
with import/boilerplate filtering and contiguous range merging.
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


def _is_boilerplate_line(raw_line: str) -> bool:
    s = raw_line.strip()
    if not s:
        return True
    if s.startswith(("import ", "from ", "export type ", "export interface ")):
        return True
    # Pure braces/brackets/closing tags
    if re.fullmatch(r"[\{\}\(\)\[\];,\s]+", s):
        return True
    return False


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
    Merges contiguous overlapping duplicate windows into single ranges.
    `files` is a list of dicts with keys 'path' and 'content'.
    """
    hash_map: dict[str, list[dict[str, Any]]] = {}

    for file_info in files:
        path = file_info["path"]
        content = file_info.get("content", "")
        raw_lines = content.splitlines()

        if len(raw_lines) < min_lines:
            continue

        normalized_lines = [normalize_line(line) for line in raw_lines]
        boilerplate_flags = [_is_boilerplate_line(line) for line in raw_lines]

        for i in range(len(raw_lines) - min_lines + 1):
            window = normalized_lines[i : i + min_lines]
            bp_slice = boilerplate_flags[i : i + min_lines]

            # Require meaningful non-import / non-brace code density
            meaningful_lines = sum(1 for b in bp_slice if not b)
            if meaningful_lines < max(3, min_lines // 2):
                continue
            if sum(len(w) for w in window) < 40:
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

    # Collect raw matches with >= 2 occurrences
    raw_duplicates = []
    for h, occurrences in hash_map.items():
        if len(occurrences) >= 2:
            raw_duplicates.append({
                "hash": h,
                "occurrences": occurrences,
                "lines_count": min_lines,
            })

    # Merge contiguous/overlapping duplicate ranges across identical file sets
    merged_by_files: dict[tuple[str, ...], list[dict[str, Any]]] = {}
    for dup in raw_duplicates:
        # Sort occurrences by (file, line_start) so contiguous shifts line up
        occs = sorted(dup["occurrences"], key=lambda o: (o["file"], o["line_start"]))
        file_key = tuple(o["file"] for o in occs)
        bucket = merged_by_files.setdefault(file_key, [])

        merged = False
        for existing in bucket:
            if len(existing["occurrences"]) != len(occs):
                continue
            # Check if every occurrence overlaps or immediately follows existing occurrence
            is_contiguous = all(
                o["line_start"] <= ex["line_end"] + 2 and o["line_start"] >= ex["line_start"]
                for ex, o in zip(existing["occurrences"], occs)
            )
            if is_contiguous:
                for ex, o in zip(existing["occurrences"], occs):
                    ex["line_end"] = max(ex["line_end"], o["line_end"])
                existing["lines_count"] = max(
                    ex["line_end"] - ex["line_start"] + 1 for ex in existing["occurrences"]
                )
                merged = True
                break

        if not merged:
            bucket.append({
                "hash": dup["hash"],
                "occurrences": [dict(o) for o in occs],
                "lines_count": dup["lines_count"],
            })

    final_duplicates: list[dict[str, Any]] = []
    for items in merged_by_files.values():
        final_duplicates.extend(items)

    return final_duplicates
