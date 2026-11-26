"""
Validators for AI output schema and patch boundary scope.
"""

import json
import re
from typing import Any
from backend.app.services.ai.base import AIProposal


class AIValidationError(Exception):
    """Raised when an AI response fails schema or patch scope validation."""
    pass


def validate_ai_json_output(raw_output: str | dict[str, Any]) -> AIProposal:
    """
    Parses and validates AI response against AIProposal schema.
    """
    if isinstance(raw_output, str):
        # Strip potential markdown code fences ```json ... ```
        cleaned = raw_output.strip()
        if cleaned.startswith("```"):
            cleaned = re.sub(r"^```(?:json)?\s*", "", cleaned)
            cleaned = re.sub(r"\s*```$", "", cleaned)
        try:
            data = json.loads(cleaned)
        except json.JSONDecodeError as e:
            raise AIValidationError(f"AI response is not valid JSON: {str(e)}")
    else:
        data = raw_output

    if not isinstance(data, dict):
        raise AIValidationError("AI output must be a JSON dictionary object.")

    required_fields = ["summary", "rationale", "risks", "unified_diff", "modified_code"]
    missing = [f for f in required_fields if f not in data or not str(data[f]).strip()]
    if missing:
        raise AIValidationError(f"AI output schema missing required fields: {', '.join(missing)}")

    return AIProposal(
        summary=str(data["summary"]),
        rationale=str(data["rationale"]),
        analogy=data.get("analogy"),
        steps=data.get("steps", []),
        risks=str(data["risks"]),
        affected_symbols=data.get("affected_symbols", []),
        unified_diff=str(data["unified_diff"]),
        modified_code=str(data["modified_code"]),
    )


def validate_patch_scope(unified_diff: str, target_file_path: str) -> tuple[bool, str | None]:
    """
    Verifies that the unified diff touches ONLY the specified target_file_path,
    and does not contain path traversal (../) or references to other files.
    Returns (is_valid, error_message).
    """
    if not unified_diff.strip():
        return False, "Unified diff is empty."

    # Check for path traversal in diff headers
    if ".." in unified_diff:
        return False, "Security violation: path traversal detected in unified diff."

    # Extract target files from diff headers (e.g. --- a/path +++ b/path)
    file_headers = re.findall(r"^--- [ab]/(.*?)$", unified_diff, re.MULTILINE)
    target_clean = target_file_path.replace("\\", "/").lstrip("/")

    for header_file in file_headers:
        cleaned_header = header_file.replace("\\", "/").lstrip("/")
        if cleaned_header != target_clean and not cleaned_header.endswith(target_clean):
            return False, f"Patch scope violation: diff touches unexpected path '{cleaned_header}', expected '{target_clean}'."

    return True, None

