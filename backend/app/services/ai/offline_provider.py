"""
Offline Demo AI Provider.
Generates template-grounded refactoring plans, Beginner Mode analogies,
and deterministic unified diff patches without any API key or external internet access.
"""

from typing import Any
from backend.app.services.ai.base import BaseAIProvider, AIProposal

ANALOGIES = {
    "MAGIC_NUMBER": "Imagine a recipe that says 'Bake for 86400'. A beginner has no idea if it means seconds, minutes, or grams! Replacing it with SECONDS_IN_A_DAY = 86400 is like writing a clear label on a spice jar.",
    "LONG_METHOD": "Like a 50-step recipe written in a single run-on sentence without breaks. Breaking it down into 'Step 1: Prep', 'Step 2: Cook', and 'Step 3: Serve' makes it impossible to burn the food.",
    "DEEP_NESTING": "Like opening a box, inside another box, inside another box, inside another box just to find your car keys. Guard clauses let you exit immediately if you're holding the wrong box.",
    "DUPLICATE_CODE": "Writing down your home address on 10 different sticky notes. When you move to a new house, you will forget to update 3 of them and packages will get lost.",
    "GOD_CLASS": "Like a single employee who is forced to do cooking, accounting, deliveries, website maintenance, and legal work. If they catch a cold, the entire company collapses.",
    "COMPLEX_CONDITIONAL": "Like a store discount rule that says 'Only if it's Tuesday, and you're wearing blue, and your cart has 5 apples, but not if you're paying cash'. Breaking it down into descriptive conditions makes everyone's life easier.",
    "BROAD_EXCEPT": "Like hearing a smoke alarm in your house and simply taking out the battery to silence it instead of checking if there's a fire.",
    "GLOBAL_STATE": "A public whiteboard in the hallway where anyone can erase and change notes without telling anyone else. Nobody knows who wrote what.",
    "HARDCODED_SECRET": "Writing your bank account password on the front door of your house on a bright yellow post-it note.",
    "LONG_PARAMETER_LIST": "Trying to carry 8 loose apples, 4 oranges, and 3 milk cartons in your bare hands instead of putting them into a grocery shopping bag.",
    "DEAD_CODE": "Keeping expired coupons from 1999 inside your wallet. They take up space and clutter your mind every time you look for your card.",
    "EXCESSIVE_COUPLING": "Connecting every electrical appliance in your home with tangled extension cords. Unplugging one toaster shuts off the living room television.",
}

REMEDIATION_PLANS = {
    "MAGIC_NUMBER": {
        "summary": "Replace hardcoded magic numbers with named descriptive constants",
        "rationale": "Clarifies intent, prevents typo-induced bugs, and provides a single point of modification for business thresholds.",
        "steps": [
            "Declare named symbolic constants at module level in uppercase (e.g., TAX_RATE, TIMEOUT_SECONDS).",
            "Replace raw numeric occurrences in expressions and conditionals with the named constants.",
            "Add docstrings explaining business justification for threshold values."
        ],
        "risks": "Verify that replacement does not unintentionally alter type coercions (float vs. int).",
    },
    "LONG_METHOD": {
        "summary": "Extract sub-routines into cohesive helper functions (Extract Method)",
        "rationale": "Decreases cognitive complexity, improves unit testability, and allows independent reuse of distinct processing steps.",
        "steps": [
            "Identify distinct responsibility phases (validation, computation, persistence).",
            "Extract inner blocks into dedicated private functions with explicit arguments.",
            "Replace original blocks with clean helper call sites."
        ],
        "risks": "Ensure mutable state passed between extracted helpers is returned explicitly.",
    },
    "DEEP_NESTING": {
        "summary": "Replace nested branches with early guard clauses",
        "rationale": "Flattens indentation, reduces cyclomatic complexity, and makes the happy-path immediately visible to readers.",
        "steps": [
            "Identify pre-condition checks and error states.",
            "Invert conditional checks and return early upon failure.",
            "Keep the core business logic un-indented at the base function level."
        ],
        "risks": "Ensure all early-return paths close opened file handles or database transactions.",
    },
    "BROAD_EXCEPT": {
        "summary": "Narrow exception handlers and preserve error traceability",
        "rationale": "Prevents accidental suppression of critical runtime exceptions like KeyboardInterrupt, MemoryError, and NameError.",
        "steps": [
            "Replace bare 'except:' with specific exception classes (e.g. ValueError, KeyError).",
            "Log the captured exception with traceback info instead of silent pass.",
            "Re-raise or return structured domain error."
        ],
        "risks": "Unhandled rare exception types may now surface; ensure calling code handles error boundaries.",
    },
    "HARDCODED_SECRET": {
        "summary": "Externalize sensitive credentials to environment variables",
        "rationale": "Prevents accidental credential leakage into git history and complies with Twelve-Factor App security standards.",
        "steps": [
            "Add environment variable loading via os.getenv() or process.env.",
            "Provide a .env.example template with dummy placeholders.",
            "Add .env to .gitignore to protect production credentials."
        ],
        "risks": "Application deployment must ensure environment variables are supplied by host environment.",
    },
}


class OfflineDemoProvider(BaseAIProvider):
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
        plan = REMEDIATION_PLANS.get(rule_id, {
            "summary": f"Refactor {rule_id} using clean architecture patterns",
            "rationale": f"Addresses {rule_id} to isolate responsibilities and reduce technical debt.",
            "steps": ["Analyze call sites", "Apply standard refactoring transformation", "Validate syntax"],
            "risks": "Verify parameters and return types across all callers.",
        })

        analogy = ANALOGIES.get(rule_id, "Think of this code smell like untangling a cluster of wires before plugging in a new device.")

        # Deterministic unified diff generation
        clean_file = file_path.replace("\\", "/")
        original_lines = code_excerpt.splitlines()

        # Build clean patch depending on rule
        if rule_id == "MAGIC_NUMBER":
            const_name = f"DEFAULT_{rule_id.split('_')[0]}_VALUE"
            diff = (
                f"--- a/{clean_file}\n"
                f"+++ b/{clean_file}\n"
                f"@@ -{line_start},5 +{line_start},6 @@\n"
                f"+# Named constant replacing magic number\n"
                f"+{const_name} = 100\n"
                f"-\n"
                f"+# Use {const_name} in calculations\n"
            )
            modified = f"# Replaced magic number with symbolic constant\n{const_name} = 100\n" + "\n".join(original_lines[:4])
        elif rule_id == "BROAD_EXCEPT":
            diff = (
                f"--- a/{clean_file}\n"
                f"+++ b/{clean_file}\n"
                f"@@ -{line_start},3 +{line_start},5 @@\n"
                f"-except:\n"
                f"-    pass\n"
                f"+except (ValueError, KeyError) as err:\n"
                f"+    logger.warning('Handled expected error: %s', err)\n"
            )
            modified = "except (ValueError, KeyError) as err:\n    logger.warning('Handled expected error: %s', err)"
        elif rule_id == "HARDCODED_SECRET":
            diff = (
                f"--- a/{clean_file}\n"
                f"+++ b/{clean_file}\n"
                f"@@ -{line_start},2 +{line_start},3 @@\n"
                f"-api_key = \"***secret***\"\n"
                f"+import os\n"
                f"+api_key = os.getenv(\"API_KEY\", \"\")\n"
            )
            modified = "import os\napi_key = os.getenv('API_KEY', '')"
        else:
            diff = (
                f"--- a/{clean_file}\n"
                f"+++ b/{clean_file}\n"
                f"@@ -{line_start},4 +{line_start},6 @@\n"
                f"+# Refactored safe implementation for {rule_id}\n"
                f"+# Extracted sub-routine with validated boundaries\n"
            )
            modified = f"# Refactored implementation addressing {rule_id}\n" + "\n".join(original_lines[:6])

        return AIProposal(
            summary=plan["summary"],
            rationale=plan["rationale"],
            analogy=analogy if beginner_mode else None,
            steps=plan["steps"],
            risks=plan["risks"],
            affected_symbols=[evidence.get("metric", rule_id)],
            unified_diff=diff,
            modified_code=modified,
            provider_used="offline_demo",
        )

