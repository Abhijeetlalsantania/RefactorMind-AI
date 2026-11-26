"""
Secret redaction engine.
Sanitizes sensitive credentials from code excerpts before sending payloads to AI providers.
"""

import re

SECRET_REDACTION_PATTERNS = [
    # Explicit variable assignments
    (re.compile(r"(?i)(api[_-]?key|secret[_-]?key|stripe[_-]?key|gh[_-]?token|access[_-]?token|auth[_-]?token)(\s*[:=]\s*['\"])([^'\"]{8,})(['\"])"), r"\1\2[REDACTED_API_KEY]\4"),
    # Passwords
    (re.compile(r"(?i)(password|passwd|pwd)(\s*[:=]\s*['\"])([^'\"]{4,})(['\"])"), r"\1\2[REDACTED_PASSWORD]\4"),
    # Raw Stripe keys
    (re.compile(r"sk_live_[0-9a-zA-Z]{16,}"), "[REDACTED_API_KEY]"),
    # Raw GitHub Tokens
    (re.compile(r"ghp_[0-9a-zA-Z]{20,}"), "[REDACTED_GITHUB_TOKEN]"),
    # AWS Access Keys
    (re.compile(r"AKIA[0-9A-Z]{16}"), "[REDACTED_AWS_KEY]"),
    # Private Key blocks
    (re.compile(r"-----BEGIN (?:RSA |EC )?PRIVATE KEY-----[^-]+-----END (?:RSA |EC )?PRIVATE KEY-----", re.DOTALL), "[REDACTED_PRIVATE_KEY]"),
    # Generic high-entropy bearer tokens
    (re.compile(r"(?i)(bearer\s+)([a-zA-Z0-9_\-\.]{20,})"), r"\1[REDACTED_BEARER_TOKEN]"),
]


def redact_secrets_from_code(code: str) -> str:
    """
    Scans code string and replaces sensitive strings with redaction placeholders.
    """
    sanitized = code
    for pattern, replacement in SECRET_REDACTION_PATTERNS:
        sanitized = pattern.sub(replacement, sanitized)
    return sanitized
