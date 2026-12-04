"""
Base interface and schemas for AI refactoring providers.
"""

from abc import ABC, abstractmethod
from typing import Optional
from pydantic import BaseModel, Field


class AIProposal(BaseModel):
    summary: str
    rationale: str
    analogy: Optional[str] = None
    steps: list[str] = Field(default_factory=list)
    risks: str
    affected_symbols: list[str] = Field(default_factory=list)
    unified_diff: str
    modified_code: str
    provider_used: str = "offline_demo"


class BaseAIProvider(ABC):
    @abstractmethod
    async def generate_proposal(
        self,
        rule_id: str,
        language: str,
        file_path: str,
        line_start: int,
        line_end: int,
        code_excerpt: str,
        description: str,
        evidence: dict,
        beginner_mode: bool = False,
    ) -> AIProposal:
        """Generates structured refactoring proposal and diff for a finding."""
        pass

