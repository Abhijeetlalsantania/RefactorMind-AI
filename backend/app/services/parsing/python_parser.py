"""
Python AST parser using standard library `ast`.
Extracts symbols, metrics, and AST features for anti-pattern detection.
"""

import ast
from typing import Any
from backend.app.core.config import settings
from backend.app.services.parsing.models import (
    ParsedCodeFile,
    FunctionSymbol,
    ClassSymbol,
    ImportSymbol,
    LiteralOccurrence,
)


class ComplexityVisitor(ast.NodeVisitor):
    """Calculates McCabe Cyclomatic Complexity for an AST subtree."""
    def __init__(self) -> None:
        self.complexity = 1

    def visit_If(self, node: ast.If) -> None:
        self.complexity += 1
        self.generic_visit(node)

    def visit_For(self, node: ast.For) -> None:
        self.complexity += 1
        self.generic_visit(node)

    def visit_AsyncFor(self, node: ast.AsyncFor) -> None:
        self.complexity += 1
        self.generic_visit(node)

    def visit_While(self, node: ast.While) -> None:
        self.complexity += 1
        self.generic_visit(node)

    def visit_ExceptHandler(self, node: ast.ExceptHandler) -> None:
        self.complexity += 1
        self.generic_visit(node)

    def visit_With(self, node: ast.With) -> None:
        self.complexity += 1
        self.generic_visit(node)

    def visit_Assert(self, node: ast.Assert) -> None:
        self.complexity += 1
        self.generic_visit(node)

    def visit_BoolOp(self, node: ast.BoolOp) -> None:
        # Each operand after the first adds a branch
        self.complexity += len(node.values) - 1
        self.generic_visit(node)

    def visit_IfExp(self, node: ast.IfExp) -> None:
        self.complexity += 1
        self.generic_visit(node)


def calculate_max_nesting(node: ast.AST, current_depth: int = 0) -> int:
    """Calculates maximum block nesting depth inside a function or loop."""
    nesting_nodes = (ast.If, ast.For, ast.AsyncFor, ast.While, ast.Try, ast.With, ast.AsyncWith)
    max_depth = current_depth

    for child in ast.iter_child_nodes(node):
        if isinstance(child, nesting_nodes):
            depth = calculate_max_nesting(child, current_depth + 1)
            if depth > max_depth:
                max_depth = depth
        elif isinstance(child, (ast.FunctionDef, ast.AsyncFunctionDef, ast.ClassDef)):
            # Do not cross into nested functions/classes for the parent's count
            continue
        else:
            depth = calculate_max_nesting(child, current_depth)
            if depth > max_depth:
                max_depth = depth

    return max_depth


def count_bool_operators(expr: ast.AST) -> int:
    """Counts boolean operators (and, or) in a condition expression."""
    count = 0
    for child in ast.walk(expr):
        if isinstance(child, ast.BoolOp):
            count += len(child.values) - 1
    return count


def check_dead_code_in_body(body: list[ast.stmt]) -> list[dict[str, Any]]:
    """Detects statements that follow terminal control statements (return, raise, break, continue)."""
    dead_blocks = []
    has_terminated = False
    terminator_line = 0

    for stmt in body:
        if has_terminated:
            dead_blocks.append({
                "line_start": stmt.lineno,
                "line_end": getattr(stmt, "end_lineno", stmt.lineno),
                "terminated_by_line": terminator_line,
            })
        elif isinstance(stmt, (ast.Return, ast.Raise, ast.Break, ast.Continue)):
            has_terminated = True
            terminator_line = stmt.lineno

    return dead_blocks


def parse_python_source(code: str, file_path: str) -> ParsedCodeFile:
    """
    Parses Python source code into structured ParsedCodeFile.
    Falls back gracefully if syntax error occurs.
    """
    raw_lines = code.splitlines()
    total_lines = len(raw_lines)
    parsed = ParsedCodeFile(
        file_path=file_path,
        language="python",
        total_lines=total_lines,
        raw_lines=raw_lines,
    )

    try:
        tree = ast.parse(code, filename=file_path)
    except SyntaxError:
        return parsed

    # 1. Imports
    for node in ast.walk(tree):
        if isinstance(node, ast.Import):
            for alias in node.names:
                parsed.imports.append(ImportSymbol(
                    module=alias.name,
                    imported_names=[alias.asname or alias.name],
                    line=node.lineno,
                ))
        elif isinstance(node, ast.ImportFrom):
            mod = node.module or ""
            names = [a.name for a in node.names]
            parsed.imports.append(ImportSymbol(
                module=mod,
                imported_names=names,
                line=node.lineno,
            ))

    # 2. Classes and Functions
    class_methods_map: dict[str, list[str]] = {}

    for node in tree.body:
        if isinstance(node, ast.ClassDef):
            c_loc = (getattr(node, "end_lineno", node.lineno) - node.lineno) + 1
            methods = []
            for item in node.body:
                if isinstance(item, (ast.FunctionDef, ast.AsyncFunctionDef)):
                    methods.append(item.name)

            class_methods_map[node.name] = methods
            parsed.classes.append(ClassSymbol(
                name=node.name,
                line_start=node.lineno,
                line_end=getattr(node, "end_lineno", node.lineno),
                loc=c_loc,
                methods=methods,
                bases=[ast.unparse(b) for b in node.bases] if hasattr(ast, "unparse") else [],
            ))

    # Function visitor for both top-level and methods
    for node in ast.walk(tree):
        if isinstance(node, (ast.FunctionDef, ast.AsyncFunctionDef)):
            fn_loc = (getattr(node, "end_lineno", node.lineno) - node.lineno) + 1
            # Params
            raw_args = [arg.arg for arg in node.args.args]
            # Check if method
            is_method = False
            parent_class = None
            for c_name, c_methods in class_methods_map.items():
                if node.name in c_methods:
                    is_method = True
                    parent_class = c_name
                    break

            cleaned_args = [a for a in raw_args if a not in ("self", "cls")] if is_method else raw_args

            comp_visitor = ComplexityVisitor()
            comp_visitor.visit(node)
            max_depth = calculate_max_nesting(node, current_depth=0)

            parsed.functions.append(FunctionSymbol(
                name=node.name,
                line_start=node.lineno,
                line_end=getattr(node, "end_lineno", node.lineno),
                loc=fn_loc,
                parameters=cleaned_args,
                is_method=is_method,
                parent_class=parent_class,
                cyclomatic_complexity=comp_visitor.complexity,
                max_nesting_depth=max_depth,
                docstring=ast.get_docstring(node),
            ))

            # Dead code check in function body
            dead = check_dead_code_in_body(node.body)
            parsed.dead_code_blocks.extend(dead)

        # Global modifications
        elif isinstance(node, ast.Global):
            for name in node.names:
                parsed.global_modifications.append({
                    "name": name,
                    "line": node.lineno,
                })

        # Broad Exceptions
        elif isinstance(node, ast.ExceptHandler):
            # bare except or except Exception / BaseException
            is_broad = False
            ex_name = None
            if node.type is None:
                is_broad = True
                ex_name = "bare except"
            elif isinstance(node.type, ast.Name) and node.type.id in ("Exception", "BaseException"):
                is_broad = True
                ex_name = node.type.id

            if is_broad:
                # check if empty/pass body
                body_is_trivial = False
                if len(node.body) == 1:
                    stmt = node.body[0]
                    if isinstance(stmt, (ast.Pass, ast.Expr)):
                        body_is_trivial = True

                parsed.broad_exceptions.append({
                    "line": node.lineno,
                    "exception_type": ex_name,
                    "trivial_body": body_is_trivial,
                })

        # Complex Conditionals
        elif isinstance(node, (ast.If, ast.While, ast.IfExp)):
            cond_terms = count_bool_operators(node.test)
            if cond_terms >= settings.COMPLEX_CONDITIONAL_TERMS_THRESHOLD:
                parsed.complex_conditionals.append({
                    "line": node.lineno,
                    "operator_count": cond_terms + 1,
                })

        # Magic numbers
        elif isinstance(node, ast.Constant):
            if isinstance(node.value, (int, float)) and not isinstance(node.value, bool):
                val = node.value
                if val not in settings.MAGIC_NUMBER_ALLOWED:
                    # Exclude docstrings or line numbers
                    parsed.magic_numbers.append(LiteralOccurrence(
                        value=val,
                        line=node.lineno,
                        context=raw_lines[node.lineno - 1] if 0 < node.lineno <= len(raw_lines) else "",
                    ))

    return parsed

