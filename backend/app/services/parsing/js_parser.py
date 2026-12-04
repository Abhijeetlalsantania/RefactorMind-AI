"""
Lightweight JavaScript and TypeScript structural parser.
Provides pure Python structural parsing for functions, classes, imports,
metrics, and anti-pattern patterns without external binary dependencies.
"""

import re
from typing import Any
from backend.app.core.config import settings
from backend.app.services.parsing.models import (
    ParsedCodeFile,
    FunctionSymbol,
    ClassSymbol,
    ImportSymbol,
    LiteralOccurrence,
)


def count_js_complexity(code_snippet: str) -> int:
    """Estimates cyclomatic complexity from branching keywords and operators."""
    keywords = [
        r"\bif\b", r"\belse\s+if\b", r"\bfor\b", r"\bwhile\b",
        r"\bcatch\b", r"\bcase\b", r"\&\&", r"\|\|", r"\?"
    ]
    complexity = 1
    for kw in keywords:
        complexity += len(re.findall(kw, code_snippet))
    return complexity


def parse_javascript_source(code: str, file_path: str) -> ParsedCodeFile:
    """
    Parses JS/TS code into structured symbols and metrics.
    """
    raw_lines = code.splitlines()
    total_lines = len(raw_lines)
    parsed = ParsedCodeFile(
        file_path=file_path,
        language="javascript" if file_path.endswith((".js", ".jsx")) else "typescript",
        total_lines=total_lines,
        raw_lines=raw_lines,
    )

    # 1. Imports: import ... from '...' or const ... = require('...')
    import_patterns = [
        r"import\s+(?:(?:\*\s+as\s+\w+|\w+|(?:\{[^}]+\}))\s+from\s+)?['\"]([^'\"]+)['\"]",
        r"(?:const|let|var)\s+(?:\{[^}]+\}|\w+)\s*=\s*require\(\s*['\"]([^'\"]+)['\"]\s*\)",
    ]
    for idx, line in enumerate(raw_lines, start=1):
        for pat in import_patterns:
            matches = re.findall(pat, line)
            for m in matches:
                parsed.imports.append(ImportSymbol(
                    module=m,
                    imported_names=[],
                    line=idx,
                ))

    # 2. Classes: class ClassName [extends Parent] { ... }
    class_pattern = re.compile(r"class\s+([A-Za-z0-9_$]+)(?:\s+extends\s+([A-Za-z0-9_$]+))?\s*\{")
    for idx, line in enumerate(raw_lines, start=1):
        m = class_pattern.search(line)
        if m:
            class_name = m.group(1)
            base_class = [m.group(2)] if m.group(2) else []
            # Find matching closing brace
            brace_count = 0
            end_line = idx
            methods = []
            for j in range(idx - 1, total_lines):
                cur_line = raw_lines[j]
                brace_count += cur_line.count("{") - cur_line.count("}")
                # check for method inside class
                method_match = re.search(r"^\s*(?:async\s+)?([A-Za-z0-9_$]+)\s*\([^)]*\)\s*\{", cur_line)
                if method_match and method_match.group(1) not in ("if", "for", "while", "switch"):
                    methods.append(method_match.group(1))
                if brace_count <= 0 and j > idx - 1:
                    end_line = j + 1
                    break

            loc = (end_line - idx) + 1
            parsed.classes.append(ClassSymbol(
                name=class_name,
                line_start=idx,
                line_end=end_line,
                loc=loc,
                methods=methods,
                bases=base_class,
            ))

    # 3. Functions: function name(...) or const name = (...) => or name(...) {}
    func_pattern = re.compile(
        r"(?:function\s+([A-Za-z0-9_$]+)\s*\(([^)]*)\)|"
        r"(?:const|let|var)\s+([A-Za-z0-9_$]+)\s*=\s*(?:async\s*)?\(([^)]*)\)\s*=>|"
        r"^\s*(?:async\s+)?([A-Za-z0-9_$]+)\s*\(([^)]*)\)\s*\{)"
    )

    for idx, line in enumerate(raw_lines, start=1):
        match = func_pattern.search(line)
        if match:
            fn_name = match.group(1) or match.group(3) or match.group(5)
            params_raw = match.group(2) or match.group(4) or match.group(6) or ""
            if not fn_name or fn_name in ("if", "for", "while", "switch", "catch"):
                continue

            params = [p.strip().split("=")[0].split(":")[0].strip() for p in params_raw.split(",") if p.strip()]

            # Determine function span & control-flow nesting depth
            brace_count = 0
            end_line = idx
            max_ctrl_depth = 0
            ctrl_stack: list[int] = []  # brace depths where control structures opened
            body_lines = []
            ctrl_re = re.compile(r"^\s*(?:else\s+if|if|for|while|switch|try|catch)\b")

            for j in range(idx - 1, total_lines):
                cur_line = raw_lines[j]
                body_lines.append(cur_line)
                opens = cur_line.count("{")
                closes = cur_line.count("}")

                if j > idx - 1 and ctrl_re.search(cur_line) and opens > 0:
                    ctrl_stack.append(brace_count + 1)
                    if len(ctrl_stack) > max_ctrl_depth:
                        max_ctrl_depth = len(ctrl_stack)

                brace_count += opens - closes
                while ctrl_stack and brace_count < ctrl_stack[-1]:
                    ctrl_stack.pop()

                if brace_count <= 0 and j >= idx - 1:
                    end_line = j + 1
                    break

            loc = (end_line - idx) + 1
            body_code = "\n".join(body_lines)
            complexity = count_js_complexity(body_code)

            parsed.functions.append(FunctionSymbol(
                name=fn_name,
                line_start=idx,
                line_end=end_line,
                loc=loc,
                parameters=params,
                is_method=False,
                cyclomatic_complexity=complexity,
                max_nesting_depth=max_ctrl_depth,
            ))

    # 4. Complex Conditionals: if (...) with 3 or more && or || (supports multi-line)
    if_cond_pattern = re.compile(r"\bif\s*\(([\s\S]*?)\)\s*\{")
    for m in if_cond_pattern.finditer(code):
        cond = m.group(1)
        op_count = len(re.findall(r"\&\&|\|\|", cond))
        if op_count >= settings.COMPLEX_CONDITIONAL_TERMS_THRESHOLD:
            line_no = code[:m.start()].count("\n") + 1
            parsed.complex_conditionals.append({
                "line": line_no,
                "operator_count": op_count + 1,
            })

    # 4b. Dead Code / Unreachable blocks in JS
    # Check for functions documented as unused / superseded or unreachable statements after return/throw
    for idx, line in enumerate(raw_lines, start=1):
        if re.search(r"(?i)(no current code paths|superseded by|deprecated.*no calls)", line):
            parsed.dead_code_blocks.append({
                "line_start": idx,
                "line_end": min(total_lines, idx + 15),
                "terminated_by_line": idx,
            })

    # Check for statements directly following single-line return/throw within a block
    # (Skip multi-line return (...) / return { / JSX returns)
    terminated = False
    term_line = 0
    for idx, line in enumerate(raw_lines, start=1):
        stripped = line.strip()
        if (
            re.search(r"^\s*(?:return|throw)\b", line)
            and not stripped.startswith("//")
            and not stripped.endswith(("(", "[", "{", "=>", "?", ":", "+", "&&", "||", ","))
            and stripped.count("(") <= stripped.count(")")
            and stripped.count("{") <= stripped.count("}")
            and stripped.count("[") <= stripped.count("]")
        ):
            terminated = True
            term_line = idx
        elif terminated:
            if (
                stripped.startswith(("}", ")", "]", "<", ".", "case ", "default:", "else"))
                or not stripped
                or stripped.startswith(("//", "/*"))
            ):
                terminated = False
            else:
                parsed.dead_code_blocks.append({
                    "line_start": idx,
                    "line_end": idx,
                    "terminated_by_line": term_line,
                })
                terminated = False

    # 5. Broad catch: catch (e) {} or catch {}
    catch_pattern = re.compile(r"catch\s*(?:\([^)]*\))?\s*\{\s*(?:\/\/[^\n]*)?\s*(?:console\.log\([^)]*\);?)?\s*\}")
    for idx, line in enumerate(raw_lines, start=1):
        if catch_pattern.search(line):
            parsed.broad_exceptions.append({
                "line": idx,
                "exception_type": "empty catch",
                "trivial_body": True,
            })

    # 6. Global State: window.foo = ... or global.foo = ...
    global_pattern = re.compile(r"\b(window|global|globalThis)\.([A-Za-z0-9_$]+)\s*=")
    for idx, line in enumerate(raw_lines, start=1):
        m = global_pattern.search(line)
        if m:
            parsed.global_modifications.append({
                "name": f"{m.group(1)}.{m.group(2)}",
                "line": idx,
            })

    # 7. Magic Numbers (strip comments, quoted strings, template literals, and hex colors)
    num_pattern = re.compile(r"(?<![A-Za-z0-9_$\-])(\d+(?:\.\d+)?)(?![A-Za-z0-9_$])")
    for idx, line in enumerate(raw_lines, start=1):
        code_part = line.split("//")[0].split("/*")[0]
        if "require(" in code_part or "import " in code_part:
            continue
        cleaned = re.sub(r"(['\"`]).*?\1", "", code_part)
        cleaned = re.sub(r"#[0-9a-fA-F]{3,8}\b", "", cleaned)
        for m in num_pattern.finditer(cleaned):
            val_str = m.group(1)
            try:
                val = float(val_str) if "." in val_str else int(val_str)
                if val not in settings.MAGIC_NUMBER_ALLOWED:
                    parsed.magic_numbers.append(LiteralOccurrence(
                        value=val,
                        line=idx,
                        context=line.strip(),
                    ))
            except ValueError:
                pass

    return parsed
