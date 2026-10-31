"""
Unified AST data models across supported languages.
"""

from typing import Any, Optional
from pydantic import BaseModel, Field


class FunctionSymbol(BaseModel):
    name: str
    line_start: int
    line_end: int
    loc: int
    parameters: list[str] = Field(default_factory=list)
    is_method: bool = False
    parent_class: Optional[str] = None
    cyclomatic_complexity: int = 1
    max_nesting_depth: int = 0
    docstring: Optional[str] = None


class ClassSymbol(BaseModel):
    name: str
    line_start: int
    line_end: int
    loc: int
    methods: list[str] = Field(default_factory=list)
    bases: list[str] = Field(default_factory=list)


class ImportSymbol(BaseModel):
    module: str
    imported_names: list[str] = Field(default_factory=list)
    line: int


class LiteralOccurrence(BaseModel):
    value: Any
    line: int
    context: str = ""


class ParsedCodeFile(BaseModel):
    file_path: str
    language: str
    total_lines: int
    functions: list[FunctionSymbol] = Field(default_factory=list)
    classes: list[ClassSymbol] = Field(default_factory=list)
    imports: list[ImportSymbol] = Field(default_factory=list)
    global_modifications: list[dict[str, Any]] = Field(default_factory=list)
    broad_exceptions: list[dict[str, Any]] = Field(default_factory=list)
    complex_conditionals: list[dict[str, Any]] = Field(default_factory=list)
    magic_numbers: list[LiteralOccurrence] = Field(default_factory=list)
    dead_code_blocks: list[dict[str, Any]] = Field(default_factory=list)
    raw_lines: list[str] = Field(default_factory=list)

