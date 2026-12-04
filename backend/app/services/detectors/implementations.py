"""
The Twelve Code Anti-Pattern Detectors for RefactorMind AI.
"""

import re
from typing import Any
from backend.app.core.config import settings
from backend.app.services.detectors.base import BaseDetector, FindingDraft
from backend.app.services.parsing.models import ParsedCodeFile


# 1. LONG_METHOD
class LongMethodDetector(BaseDetector):
    rule_id = "LONG_METHOD"
    name = "Long Method"
    category = "Size & Complexity"
    severity = "high"
    confidence = "Measured"
    false_positive_notes = "Dispatch tables, switch statements, and declarative UI builders may legitimately exceed length limits."
    remediation_template = "Extract sub-tasks into cohesive private helper functions (Extract Method refactoring)."

    def detect(self, analysis_context: dict[str, Any]) -> list[FindingDraft]:
        threshold = self.thresholds.get("loc_threshold", settings.LONG_METHOD_LOC_THRESHOLD)
        findings = []
        for pf in analysis_context.get("parsed_files", []):
            for fn in pf.functions:
                if fn.loc > threshold:
                    findings.append(FindingDraft(
                        rule_id=self.rule_id,
                        language=pf.language,
                        severity=self.severity,
                        confidence=self.confidence,
                        file_path=pf.file_path,
                        line_start=fn.line_start,
                        line_end=fn.line_end,
                        affected_symbol=fn.name,
                        description=f"Function '{fn.name}' has {fn.loc} lines of code, exceeding threshold of {threshold}.",
                        evidence_json={
                            "metric": "lines_of_code",
                            "measured_value": fn.loc,
                            "threshold": threshold,
                            "cyclomatic_complexity": fn.cyclomatic_complexity,
                        },
                        remediation_advice=self.remediation_template,
                    ))
        return findings


# 2. DEEP_NESTING
class DeepNestingDetector(BaseDetector):
    rule_id = "DEEP_NESTING"
    name = "Deep Nesting"
    category = "Complexity"
    severity = "high"
    confidence = "Measured"
    false_positive_notes = "Complex mathematical transforms or matrix manipulations may intentionally nest loops."
    remediation_template = "Use guard clauses and early returns (Replace Nested Conditional with Guard Clauses) or extract inner loops."

    def detect(self, analysis_context: dict[str, Any]) -> list[FindingDraft]:
        threshold = self.thresholds.get("nesting_threshold", settings.DEEP_NESTING_THRESHOLD)
        findings = []
        for pf in analysis_context.get("parsed_files", []):
            for fn in pf.functions:
                if fn.max_nesting_depth > threshold:
                    findings.append(FindingDraft(
                        rule_id=self.rule_id,
                        language=pf.language,
                        severity=self.severity,
                        confidence=self.confidence,
                        file_path=pf.file_path,
                        line_start=fn.line_start,
                        line_end=fn.line_end,
                        affected_symbol=fn.name,
                        description=f"Function '{fn.name}' has nesting depth of {fn.max_nesting_depth}, exceeding threshold of {threshold}.",
                        evidence_json={
                            "metric": "nesting_depth",
                            "measured_value": fn.max_nesting_depth,
                            "threshold": threshold,
                        },
                        remediation_advice=self.remediation_template,
                    ))
        return findings


# 3. DUPLICATE_CODE
class DuplicateCodeDetector(BaseDetector):
    rule_id = "DUPLICATE_CODE"
    name = "Duplicate Code"
    category = "Maintainability"
    severity = "medium"
    confidence = "Measured"
    false_positive_notes = "Boilerplate initialization or structural patterns in test suites may appear duplicate."
    remediation_template = "Consolidate repeated logic into a shared utility function or base class (Pull Up Method)."

    def detect(self, analysis_context: dict[str, Any]) -> list[FindingDraft]:
        findings = []
        duplicates = analysis_context.get("duplicates", [])
        for item in duplicates:
            occurrences = item.get("occurrences", [])
            if len(occurrences) >= 2:
                primary = occurrences[0]
                other_locations = [f"{o['file']}:{o['line_start']}-{o['line_end']}" for o in occurrences[1:]]
                findings.append(FindingDraft(
                    rule_id=self.rule_id,
                    language="multi",
                    severity=self.severity,
                    confidence=self.confidence,
                    file_path=primary["file"],
                    line_start=primary["line_start"],
                    line_end=primary["line_end"],
                    affected_symbol="duplicate_block",
                    description=f"Identical code block of {item['lines_count']} lines found in {len(occurrences)} places: {', '.join(other_locations)}.",
                    evidence_json={
                        "metric": "duplicate_block_lines",
                        "measured_value": item["lines_count"],
                        "occurrence_count": len(occurrences),
                        "other_locations": other_locations,
                    },
                    remediation_advice=self.remediation_template,
                ))
        return findings


# 4. GOD_CLASS
class GodClassDetector(BaseDetector):
    rule_id = "GOD_CLASS"
    name = "God Class"
    category = "Architecture"
    severity = "critical"
    confidence = "Measured"
    false_positive_notes = "Facade classes or generated ORM models can have high method counts without violating SRP."
    remediation_template = "Split into smaller, cohesive domain services following the Single Responsibility Principle."

    def detect(self, analysis_context: dict[str, Any]) -> list[FindingDraft]:
        loc_thresh = self.thresholds.get("class_loc_threshold", settings.GOD_CLASS_LOC_THRESHOLD)
        meth_thresh = self.thresholds.get("class_methods_threshold", settings.GOD_CLASS_METHODS_THRESHOLD)
        findings = []
        for pf in analysis_context.get("parsed_files", []):
            for cls in pf.classes:
                is_god = cls.loc > loc_thresh or len(cls.methods) > meth_thresh
                if is_god:
                    findings.append(FindingDraft(
                        rule_id=self.rule_id,
                        language=pf.language,
                        severity=self.severity,
                        confidence=self.confidence,
                        file_path=pf.file_path,
                        line_start=cls.line_start,
                        line_end=cls.line_end,
                        affected_symbol=cls.name,
                        description=f"Class '{cls.name}' has {cls.loc} lines and {len(cls.methods)} methods, centralizing too much responsibility.",
                        evidence_json={
                            "metric": "class_metrics",
                            "lines_of_code": cls.loc,
                            "method_count": len(cls.methods),
                            "loc_threshold": loc_thresh,
                            "method_threshold": meth_thresh,
                        },
                        remediation_advice=self.remediation_template,
                    ))
        return findings


# 5. COMPLEX_CONDITIONAL
class ComplexConditionalDetector(BaseDetector):
    rule_id = "COMPLEX_CONDITIONAL"
    name = "Complex Conditional"
    category = "Complexity"
    severity = "medium"
    confidence = "Measured"
    false_positive_notes = "Parsing grammar tokens or schema validations may require multi-term condition checks."
    remediation_template = "Decompose into descriptive boolean helper variables or encapsulate in a predicate function."

    def detect(self, analysis_context: dict[str, Any]) -> list[FindingDraft]:
        findings = []
        for pf in analysis_context.get("parsed_files", []):
            for cond in pf.complex_conditionals:
                findings.append(FindingDraft(
                    rule_id=self.rule_id,
                    language=pf.language,
                    severity=self.severity,
                    confidence=self.confidence,
                    file_path=pf.file_path,
                    line_start=cond["line"],
                    line_end=cond["line"],
                    affected_symbol="condition",
                    description=f"Conditional statement at line {cond['line']} contains {cond['operator_count']} boolean conditions.",
                    evidence_json={
                        "metric": "boolean_terms",
                        "measured_value": cond["operator_count"],
                        "threshold": settings.COMPLEX_CONDITIONAL_TERMS_THRESHOLD,
                    },
                    remediation_advice=self.remediation_template,
                ))
        return findings


# 6. MAGIC_NUMBER
class MagicNumberDetector(BaseDetector):
    rule_id = "MAGIC_NUMBER"
    name = "Magic Number"
    category = "Maintainability"
    severity = "low"
    confidence = "Heuristic"
    false_positive_notes = "Standard mathematical coefficients, byte conversions, or zero-indexed offsets are often benign."
    remediation_template = "Replace numeric literal with a named, descriptive constant (Replace Magic Number with Symbolic Constant)."

    def detect(self, analysis_context: dict[str, Any]) -> list[FindingDraft]:
        findings = []
        for pf in analysis_context.get("parsed_files", []):
            seen_lines = set()
            for lit in pf.magic_numbers:
                if lit.line in seen_lines:
                    continue
                seen_lines.add(lit.line)
                findings.append(FindingDraft(
                    rule_id=self.rule_id,
                    language=pf.language,
                    severity=self.severity,
                    confidence=self.confidence,
                    file_path=pf.file_path,
                    line_start=lit.line,
                    line_end=lit.line,
                    affected_symbol=str(lit.value),
                    description=f"Unnamed literal value '{lit.value}' found in logic at line {lit.line}.",
                    evidence_json={
                        "metric": "literal_value",
                        "literal": lit.value,
                        "line_context": lit.context[:100],
                    },
                    remediation_advice=self.remediation_template,
                ))
        return findings


# 7. EXCESSIVE_COUPLING
class ExcessiveCouplingDetector(BaseDetector):
    rule_id = "EXCESSIVE_COUPLING"
    name = "Excessive Coupling"
    category = "Architecture"
    severity = "high"
    confidence = "Measured"
    false_positive_notes = "Central routing or configuration aggregator modules naturally require many imports."
    remediation_template = "Introduce an intermediary abstraction, event bus, or facade to decouple direct dependencies."

    def detect(self, analysis_context: dict[str, Any]) -> list[FindingDraft]:
        threshold = self.thresholds.get("coupling_threshold", 5)
        findings = []
        coupling_data = analysis_context.get("coupling", {})
        for file_path, metrics in coupling_data.items():
            efferent = metrics.get("efferent_coupling", 0)
            circular = metrics.get("circular_dependencies", [])
            instability = metrics.get("instability", 0.0)
            is_excessive = efferent >= threshold or len(circular) > 0

            if is_excessive:
                reason = (
                    f"Circular bidirectional dependency loop with {', '.join(circular)}"
                    if circular else
                    f"Depends on {efferent} distinct modules (instability: {instability:.2f}), exceeding threshold of {threshold}"
                )
                findings.append(FindingDraft(
                    rule_id=self.rule_id,
                    language="multi",
                    severity=self.severity,
                    confidence=self.confidence,
                    file_path=file_path,
                    line_start=1,
                    line_end=min(25, metrics.get("lines_count", 25)),
                    affected_symbol="module_imports",
                    description=f"File '{file_path}' has excessive architectural coupling: {reason}.",
                    evidence_json={
                        "metric": "coupling",
                        "efferent_coupling": efferent,
                        "instability": round(instability, 2),
                        "circular_dependencies": circular,
                        "threshold": threshold,
                        "dependencies": metrics.get("outgoing_modules", [])[:10],
                    },
                    remediation_advice=self.remediation_template,
                ))
        return findings


# 8. DEAD_CODE
class DeadCodeDetector(BaseDetector):
    rule_id = "DEAD_CODE"
    name = "Dead Code"
    category = "Hygiene"
    severity = "medium"
    confidence = "Heuristic"
    false_positive_notes = "Debug fallbacks or defensive error clauses may appear unreachable in static analysis."
    remediation_template = "Remove unreachable statements and unused symbols to prevent cognitive drag."

    def detect(self, analysis_context: dict[str, Any]) -> list[FindingDraft]:
        findings = []
        for pf in analysis_context.get("parsed_files", []):
            for dead in pf.dead_code_blocks:
                findings.append(FindingDraft(
                    rule_id=self.rule_id,
                    language=pf.language,
                    severity=self.severity,
                    confidence=self.confidence,
                    file_path=pf.file_path,
                    line_start=dead["line_start"],
                    line_end=dead["line_end"],
                    affected_symbol="unreachable_code",
                    description=f"Unreachable code detected between lines {dead['line_start']} and {dead['line_end']} following control termination at line {dead.get('terminated_by_line')}.",
                    evidence_json={
                        "metric": "unreachable_block",
                        "line_start": dead["line_start"],
                        "line_end": dead["line_end"],
                        "terminated_by": dead.get("terminated_by_line"),
                    },
                    remediation_advice=self.remediation_template,
                ))
        return findings


# 9. LONG_PARAMETER_LIST
class LongParameterListDetector(BaseDetector):
    rule_id = "LONG_PARAMETER_LIST"
    name = "Long Parameter List"
    category = "Interface Design"
    severity = "medium"
    confidence = "Measured"
    false_positive_notes = "Factory constructors or dependency injection entrypoints may legitimately take several parameters."
    remediation_template = "Group related parameters into a parameter object or options dataclass (Introduce Parameter Object)."

    def detect(self, analysis_context: dict[str, Any]) -> list[FindingDraft]:
        threshold = self.thresholds.get("param_threshold", settings.LONG_PARAM_LIST_THRESHOLD)
        findings = []
        for pf in analysis_context.get("parsed_files", []):
            for fn in pf.functions:
                if len(fn.parameters) >= threshold:
                    findings.append(FindingDraft(
                        rule_id=self.rule_id,
                        language=pf.language,
                        severity=self.severity,
                        confidence=self.confidence,
                        file_path=pf.file_path,
                        line_start=fn.line_start,
                        line_end=fn.line_end,
                        affected_symbol=fn.name,
                        description=f"Function '{fn.name}' accepts {len(fn.parameters)} parameters ({', '.join(fn.parameters[:6])}), exceeding threshold of {threshold}.",
                        evidence_json={
                            "metric": "parameter_count",
                            "measured_value": len(fn.parameters),
                            "threshold": threshold,
                            "parameters": fn.parameters,
                        },
                        remediation_advice=self.remediation_template,
                    ))
        return findings


# 10. BROAD_EXCEPT
class BroadExceptDetector(BaseDetector):
    rule_id = "BROAD_EXCEPT"
    name = "Broad / Empty Exception Handler"
    category = "Reliability & Error Handling"
    severity = "high"
    confidence = "Heuristic"
    false_positive_notes = "Top-level process runners or server loops may intentionally catch all unhandled errors for graceful shutdown."
    remediation_template = "Catch specific expected exception types and ensure errors are logged or handled properly."

    def detect(self, analysis_context: dict[str, Any]) -> list[FindingDraft]:
        findings = []
        for pf in analysis_context.get("parsed_files", []):
            for ex in pf.broad_exceptions:
                findings.append(FindingDraft(
                    rule_id=self.rule_id,
                    language=pf.language,
                    severity=self.severity,
                    confidence=self.confidence,
                    file_path=pf.file_path,
                    line_start=ex["line"],
                    line_end=ex["line"],
                    affected_symbol="exception_handler",
                    description=f"Broad or unhandled exception block ({ex['exception_type']}) suppresses errors without meaningful recovery.",
                    evidence_json={
                        "metric": "exception_pattern",
                        "exception_type": ex["exception_type"],
                        "trivial_body": ex.get("trivial_body", False),
                    },
                    remediation_advice=self.remediation_template,
                ))
        return findings


# 11. GLOBAL_STATE
class GlobalStateDetector(BaseDetector):
    rule_id = "GLOBAL_STATE"
    name = "Global State Mutation"
    category = "Architecture & Concurrency"
    severity = "medium"
    confidence = "Heuristic"
    false_positive_notes = "Read-only application configuration or caching registries may utilize module-level state."
    remediation_template = "Encapsulate mutable state in an instantiated service or pass dependencies explicitly."

    def detect(self, analysis_context: dict[str, Any]) -> list[FindingDraft]:
        findings = []
        for pf in analysis_context.get("parsed_files", []):
            for g in pf.global_modifications:
                findings.append(FindingDraft(
                    rule_id=self.rule_id,
                    language=pf.language,
                    severity=self.severity,
                    confidence=self.confidence,
                    file_path=pf.file_path,
                    line_start=g["line"],
                    line_end=g["line"],
                    affected_symbol=g["name"],
                    description=f"Global variable '{g['name']}' is mutated inside local function scope, causing hidden side-effects.",
                    evidence_json={
                        "metric": "global_mutation",
                        "variable_name": g["name"],
                        "line": g["line"],
                    },
                    remediation_advice=self.remediation_template,
                ))
        return findings


# 12. HARDCODED_SECRET
class HardcodedSecretDetector(BaseDetector):
    rule_id = "HARDCODED_SECRET"
    name = "Hardcoded Secret / Credential"
    category = "Security"
    severity = "critical"
    confidence = "Heuristic"
    false_positive_notes = "Dummy tokens in mock tests or documentation examples may resemble genuine credentials."
    remediation_template = "Migrate sensitive credentials to environment variables or a secure secret manager."

    # Patterns for API keys, AWS keys, JWTs, private keys, passwords
    SECRET_PATTERNS = [
        (re.compile(r"(?i)(api[_-]?key|secret[_-]?key|access[_-]?token|auth[_-]?token)\s*[:=]\s*['\"]([^'\"]{10,})['\"]"), "API Key/Token"),
        (re.compile(r"(?i)(password|passwd|pwd)\s*[:=]\s*['\"]([^'\"]{6,})['\"]"), "Hardcoded Password"),
        (re.compile(r"AKIA[0-9A-Z]{16}"), "AWS Access Key ID"),
        (re.compile(r"-----BEGIN (?:RSA |EC )?PRIVATE KEY-----"), "Private Key Header"),
    ]

    @staticmethod
    def mask_secret(value: str) -> str:
        """Masks sensitive secret string for secure display in UI (e.g. sk_live_***abcd)."""
        if len(value) <= 6:
            return "******"
        return f"{value[:3]}***{value[-3:]}"

    def detect(self, analysis_context: dict[str, Any]) -> list[FindingDraft]:
        findings = []
        for pf in analysis_context.get("parsed_files", []):
            for idx, line in enumerate(pf.raw_lines, start=1):
                # Skip comments explaining secrets
                if line.strip().startswith(("#", "//", "/*")):
                    continue

                for pat, secret_type in self.SECRET_PATTERNS:
                    match = pat.search(line)
                    if match:
                        raw_val = match.group(2) if len(match.groups()) >= 2 else match.group(0)
                        lower_val = raw_val.lower()
                        # Skip template placeholders and UI ellipsis hints (e.g. "${key}", "vbx...")
                        if (
                            "${" in raw_val
                            or "..." in raw_val
                            or "<" in raw_val
                            or "your_" in lower_val
                            or "placeholder" in lower_val
                        ):
                            continue
                        masked = self.mask_secret(raw_val)
                        findings.append(FindingDraft(
                            rule_id=self.rule_id,
                            language=pf.language,
                            severity=self.severity,
                            confidence=self.confidence,
                            file_path=pf.file_path,
                            line_start=idx,
                            line_end=idx,
                            affected_symbol=secret_type,
                            description=f"Potential {secret_type} exposed in source code (value masked: {masked}).",
                            evidence_json={
                                "metric": "secret_exposure",
                                "secret_type": secret_type,
                                "masked_value": masked,
                            },
                            remediation_advice=self.remediation_template,
                        ))
                        break  # One secret finding per line is sufficient
        return findings
