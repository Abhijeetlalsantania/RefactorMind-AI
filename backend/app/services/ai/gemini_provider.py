"""
Google Gemini API provider for probabilistic refactoring proposals.
Reads GEMINI_API_KEY from environment or .env file.
"""

import os
from typing import Any
import httpx
from backend.app.services.ai.base import BaseAIProvider, AIProposal
from backend.app.services.ai.prompt_templates import build_refactoring_prompt
from backend.app.services.ai.validators import validate_ai_json_output
from backend.app.services.ai.offline_provider import OfflineDemoProvider

GEMINI_MODELS = [
    "gemini-3.5-flash-lite",
    "gemini-3.1-flash-lite-preview",
    "gemini-3-flash-preview",
]


class GeminiProvider(BaseAIProvider):
    def __init__(self, api_key: str | None = None) -> None:
        self.api_key = api_key or os.getenv("GEMINI_API_KEY", "")
        self.offline_fallback = OfflineDemoProvider()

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
        # If no key configured, fall back to Offline Demo provider honestly
        if not self.api_key or self.api_key.startswith("your_"):
            return await self.offline_fallback.generate_proposal(
                rule_id, language, file_path, line_start, line_end,
                code_excerpt, description, evidence, beginner_mode
            )

        system_instruction, user_content = build_refactoring_prompt(
            rule_id=rule_id,
            language=language,
            file_path=file_path,
            line_start=line_start,
            line_end=line_end,
            sanitized_code=code_excerpt,
            description=description,
            evidence=evidence,
            beginner_mode=beginner_mode,
        )

        payload = {
            "contents": [{"parts": [{"text": user_content}]}],
            "systemInstruction": {"parts": [{"text": system_instruction}]},
            "generationConfig": {
                "responseMimeType": "application/json",
                "temperature": 0.2,
            },
        }

        # Try models in priority order
        async with httpx.AsyncClient(timeout=25.0) as client:
            for model_name in GEMINI_MODELS:
                url = f"https://generativelanguage.googleapis.com/v1beta/models/{model_name}:generateContent?key={self.api_key}"
                try:
                    res = await client.post(url, json=payload)
                    if res.status_code == 200:
                        data = res.json()
                        text = data["candidates"][0]["content"]["parts"][0]["text"]
                        proposal = validate_ai_json_output(text)
                        proposal.provider_used = "gemini"
                        return proposal
                    else:
                        print(f"[WARN] Gemini model {model_name} returned {res.status_code}: {res.text[:120]}")
                except Exception as e:
                    print(f"[WARN] Error calling Gemini model {model_name}: {e}")

        # If all live API attempts fail, fall back to offline demo
        print("[WARN] All Gemini API models failed. Falling back to Offline Demo provider.")
        return await self.offline_fallback.generate_proposal(
            rule_id, language, file_path, line_start, line_end,
            code_excerpt, description, evidence, beginner_mode
        )
