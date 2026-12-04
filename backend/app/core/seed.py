"""
SQLite seed module for RefactorMind AI.
Populates reference catalogs (anti-patterns, glossary, architecture blueprint, sample metadata,
engine settings) and a clean starter set of scanned demo projects when SQLite is empty.
"""

import os
from sqlalchemy.orm import Session
from backend.app.core.config import TEMP_WORKSPACE_DIR
from backend.app.core.database import SessionLocal
from backend.app.models import (
    AppSetting,
    SampleBenchmark,
    AntiPatternGuide,
    GlossaryTerm,
    PipelineStageDoc,
    VivaQuestion,
    Project,
    RepositorySnapshot,
    RepositoryFile,
    AnalysisRun,
    AuditEvent,
)
from backend.app.services.intake.scanner import load_sample_snapshot
from backend.app.services.queue import run_analysis_pipeline_sync

DEFAULT_EXCLUSIONS = [
    "node_modules/**",
    ".git/**",
    "venv/**",
    ".venv/**",
    "dist/**",
    "build/**",
    "__pycache__/**",
    "*.min.js",
]

SEED_SAMPLES = [
    {
        "sample_key": "legacy_shop_py",
        "title": "Legacy Shop Monolith (Python)",
        "language_label": "Python 3",
        "lines_of_code": 647,
        "smells_summary": "God Class, Broad Except, Magic Numbers",
        "description": "E-commerce backend monolith with planted God Class, deep nesting, magic numbers, and duplicate logic.",
        "tags": ["Python AST", "12 detectors ready"],
        "accent_color": "indigo",
        "example_language": "python",
        "example_snippet": (
            "def calculate_order(items, user_id, tax_rate, discount_code, currency, shipping_address, is_gift):\n"
            "    total = 0\n"
            "    for item in items:\n"
            "        if item['price'] > 1000:\n"
            "            total += item['price'] * 0.85\n"
            "        else:\n"
            "            total += item['price'] * 86400 * 0.05\n"
            "    try:\n"
            "        save_to_database(total)\n"
            "    except:\n"
            "        pass\n"
            "    return total\n"
        ),
    },
    {
        "sample_key": "legacy_cart_js",
        "title": "Legacy Cart Module (JavaScript)",
        "language_label": "JavaScript / Node",
        "lines_of_code": 420,
        "smells_summary": "Deep Nesting, Dead Code, Coupling",
        "description": "Frontend shopping cart module with long functions, uncalled dead routines, and circular coupling.",
        "tags": ["JavaScript Parser", "Coupling graph"],
        "accent_color": "teal",
        "example_language": "javascript",
        "example_snippet": (
            "function checkoutCart(cart, user, coupon, currency, region, isExpress) {\n"
            "  if (cart) {\n"
            "    if (user && user.active) {\n"
            "      if (cart.items.length > 0) {\n"
            "        if (coupon === 'VIP25') {\n"
            "          return cart.total * 0.75;\n"
            "        }\n"
            "      }\n"
            "    }\n"
            "  }\n"
            "  return cart ? cart.total * 1.18 : 0;\n"
            "}\n"
        ),
    },
]

SEED_GLOSSARY = [
    ("Cyclomatic Complexity", "Graph-theoretic metric by Thomas McCabe measuring linearly independent execution paths (decision points like if, for, while). Recommended threshold <= 10."),
    ("Cognitive Complexity", "SonarSource metric evaluating how difficult a function is for humans to intuitively read and understand, penalizing nested control structures heavily."),
    ("Guard Clause", "An early conditional check and immediate return statement at the start of a routine that eliminates nested indentation blocks."),
    ("Single Responsibility (SRP)", "First SOLID principle stating a module, class, or function should have only one reason to change, isolating business responsibilities."),
    ("Rabin-Karp Rolling Hash", "String searching algorithm used in RefactorMind's token window detector to detect duplicate code fragments across multiple files in O(n) time."),
    ("Code Health Score", "RefactorMind's normalized metric (0-100) subtracting severity-weighted anti-pattern penalties scaled per thousand lines of code."),
    ("Truthful Validation", "Core safety guarantee: if a project lacks automated tests, status is reported honestly as 'Validation limited', never fabricated as 'Passed'."),
]

SEED_ANTI_PATTERNS = [
    {
        "id": "LONG_METHOD",
        "name": "Long Method",
        "category": "complexity",
        "severity": "high",
        "confidence": "Measured",
        "what_is_it": "A function or subroutine containing excessive lines of executable code (default threshold: > 50 lines).",
        "beginner_analogy": "Like a 50-step recipe written in a single run-on sentence without paragraph breaks. Breaking it down into 'Step 1: Prep', 'Step 2: Cook', and 'Step 3: Serve' prevents burning the food.",
        "why_it_hurts": "Combines multiple responsibilities, increases mental cognitive load, makes unit testing difficult, and hides subtle bugs.",
        "when_its_ok": "Pure declarative configuration tables, simple state-machine dispatchers, or builder sequences where no complex branching occurs.",
        "metric_rule": "AST line span count between function header and end token > 50 LOC.",
        "before_code": "def process_order(order_id, user_id, items, discount_code):\n    # 65 lines doing validation, coupon lookup,\n    # tax calculation, inventory checks, and email sending\n    ...",
        "after_code": "def process_order(order_id, user_id, items, discount_code):\n    validate_order(user_id, items)\n    discount = calculate_discount(discount_code, items)\n    charge_payment(user_id, items, discount)\n    send_confirmation_email(user_id, order_id)",
        "display_order": 1,
    },
    {
        "id": "DEEP_NESTING",
        "name": "Deep Control Flow Nesting",
        "category": "complexity",
        "severity": "high",
        "confidence": "Measured",
        "what_is_it": "Nested conditional branches (if / for / while / try) exceeding 3-4 levels of indentation.",
        "beginner_analogy": "Opening a box inside another box, inside another box just to find your car keys. Guard clauses let you exit immediately if you are holding the wrong box.",
        "why_it_hurts": "Creates the 'Arrow Anti-Pattern', drastically spikes cognitive complexity, and forces readers to juggle nested mental state.",
        "when_its_ok": "Multi-dimensional matrix traversals where spatial nested loops are mathematically required.",
        "metric_rule": "AST block depth counter > 3 nested control statements.",
        "before_code": "def verify_user(user):\n    if user is not None:\n        if user.is_active:\n            if user.profile is not None:\n                if user.profile.is_verified:\n                    return allow_access()",
        "after_code": "def verify_user(user):\n    if not user or not user.is_active:\n        return deny_access()\n    if not user.profile or not user.profile.is_verified:\n        return deny_access()\n    return allow_access()",
        "display_order": 2,
    },
    {
        "id": "DUPLICATE_CODE",
        "name": "Duplicate Code Blocks",
        "category": "style",
        "severity": "medium",
        "confidence": "Measured",
        "what_is_it": "Identical or near-identical sequences of code repeated across multiple functions or files.",
        "beginner_analogy": "Writing down your home address on 10 sticky notes. When you move, you forget to update 3 of them and mail gets lost.",
        "why_it_hurts": "Violates DRY. Bug fixes applied to one copy are forgotten in the other copies, causing regressions.",
        "when_its_ok": "Independent test setup code where explicit clarity outweighs shared abstraction.",
        "metric_rule": "Rabin-Karp token window match of length >= 6 lines with exact normalized sequence similarity.",
        "before_code": "# cart.py & invoice.py duplicate calculation\ntotal = sum(i.price for i in items)\ntax = total * 0.0825\nshipping = 5.99 if total < 50 else 0",
        "after_code": "def calculate_order_totals(items):\n    subtotal = sum(i.price for i in items)\n    tax = subtotal * 0.0825\n    shipping = 5.99 if subtotal < 50 else 0\n    return subtotal, tax, shipping",
        "display_order": 3,
    },
    {
        "id": "GOD_CLASS",
        "name": "God Class / Blob",
        "category": "architecture",
        "severity": "critical",
        "confidence": "Measured",
        "what_is_it": "A monolithic class that knows too much or does too much, accumulating dozens of fields and methods.",
        "beginner_analogy": "One employee forced to cook, handle payroll, fix plumbing, and drive deliveries. If they take a day off, the entire business stalls.",
        "why_it_hurts": "Centralizes coupling, causes merge conflicts, and violates the Single Responsibility Principle.",
        "when_its_ok": "Thin facade classes that strictly delegate to cohesive domain services without business logic.",
        "metric_rule": "Class with > 15 methods or > 300 lines of code.",
        "before_code": "class ShopManager:\n    # 600 lines handling auth, inventory, tax, payments, and PDF invoices",
        "after_code": "class ShopCoordinator:\n    def __init__(self, auth_svc, inv_svc, billing_svc):\n        self.auth = auth_svc\n        self.inventory = inv_svc\n        self.billing = billing_svc",
        "display_order": 4,
    },
    {
        "id": "COMPLEX_CONDITIONAL",
        "name": "Complex Boolean Conditional",
        "category": "complexity",
        "severity": "medium",
        "confidence": "Measured",
        "what_is_it": "A single boolean expression chaining 3 or more logical operators (and, or, not).",
        "beginner_analogy": "A store rule saying 'Discount applies on Tuesday if wearing blue with 5 apples, except cash unless VIP'. Impossible to verify quickly.",
        "why_it_hurts": "High chance of operator precedence bugs and hard to test all combinations clearly.",
        "when_its_ok": "Simple flat input existence checks in request guards.",
        "metric_rule": "Boolean expression term count >= 3 logical operators.",
        "before_code": "if user.age >= 18 and not user.suspended and (user.pro or user.trial) and user.country != 'XX':\n    grant_feature()",
        "after_code": "def is_eligible(user):\n    return user.age >= 18 and not user.suspended and (user.pro or user.trial) and user.country != 'XX'\n\nif is_eligible(user):\n    grant_feature()",
        "display_order": 5,
    },
    {
        "id": "MAGIC_NUMBER",
        "name": "Magic Number / Literal",
        "category": "style",
        "severity": "low",
        "confidence": "Heuristic",
        "what_is_it": "Unexplained numeric literals embedded directly in expressions without named constants.",
        "beginner_analogy": "A recipe saying 'Bake for 86400' without saying if that is seconds, minutes, or grams. Naming it SECONDS_IN_A_DAY labels the jar.",
        "why_it_hurts": "Obscures business intent and causes mismatched copy-pasted thresholds across files.",
        "when_its_ok": "Universal mathematical values like 0, 1, -1, or 2 in midpoint calculations.",
        "metric_rule": "Numeric literal outside allowed set {0, 1, 2, -1, 100}.",
        "before_code": "price = raw_amount * 1.18\nif elapsed > 86400:\n    expire()",
        "after_code": "TAX_MULTIPLIER = 1.18\nSECONDS_PER_DAY = 86400\n\nprice = raw_amount * TAX_MULTIPLIER\nif elapsed > SECONDS_PER_DAY:\n    expire()",
        "display_order": 6,
    },
    {
        "id": "EXCESSIVE_COUPLING",
        "name": "Excessive Module Coupling",
        "category": "coupling",
        "severity": "high",
        "confidence": "Measured",
        "what_is_it": "A module importing too many external modules or forming circular dependency loops.",
        "beginner_analogy": "Daisy-chaining every appliance in your house into one tangled power strip: unplugging a toaster shuts off the TV.",
        "why_it_hurts": "Prevents independent reuse and causes cascading breakage across unrelated modules.",
        "when_its_ok": "Top-level dependency-injection entrypoints whose sole job is wiring components.",
        "metric_rule": "Efferent import count >= threshold or circular dependency cycle detected.",
        "before_code": "import models, routes, serializers, mailer, auth, billing, inventory, pdf",
        "after_code": "from core.interfaces import BillingGateway, NotificationChannel",
        "display_order": 7,
    },
    {
        "id": "DEAD_CODE",
        "name": "Dead / Unreachable Code",
        "category": "style",
        "severity": "medium",
        "confidence": "Heuristic",
        "what_is_it": "Statements positioned after unconditional return, break, continue, or raise that can never execute.",
        "beginner_analogy": "Carrying expired coupons from 1999 in your wallet: they add clutter without ever working.",
        "why_it_hurts": "Misleads engineers into assuming dead branches still execute in production.",
        "when_its_ok": "Explicitly guarded debug harnesses or compile-time platform checks.",
        "metric_rule": "AST statements following terminating control-flow nodes in the same block.",
        "before_code": "def calculate_fee(amount):\n    return amount * 0.05\n    log_fee_metric(amount)  # Unreachable",
        "after_code": "def calculate_fee(amount):\n    log_fee_metric(amount)\n    return amount * 0.05",
        "display_order": 8,
    },
    {
        "id": "LONG_PARAMETER_LIST",
        "name": "Long Parameter List",
        "category": "complexity",
        "severity": "medium",
        "confidence": "Measured",
        "what_is_it": "A function signature accepting 5 or more positional arguments.",
        "beginner_analogy": "Carrying 8 loose apples and 3 milk cartons in bare hands instead of placing them in one shopping bag.",
        "why_it_hurts": "Callers easily swap argument order and every new field breaks all call sites.",
        "when_its_ok": "Mathematical formulas with standard fixed variable sets.",
        "metric_rule": "Function parameter count >= 5 arguments.",
        "before_code": "def create_user(first, last, email, age, street, city, state, zip_code):",
        "after_code": "@dataclass\nclass UserProfile:\n    first: str\n    last: str\n    email: str\n\ndef create_user(profile: UserProfile):",
        "display_order": 9,
    },
    {
        "id": "BROAD_EXCEPT",
        "name": "Broad Exception Catch",
        "category": "security",
        "severity": "high",
        "confidence": "Heuristic",
        "what_is_it": "Catching base Exception or bare except: without handling specific error types.",
        "beginner_analogy": "Pulling the battery out of a ringing smoke alarm instead of checking whether the kitchen is on fire.",
        "why_it_hurts": "Silently swallows critical runtime errors, bugs, and system interrupts.",
        "when_its_ok": "Top-level supervisor loops that explicitly log full tracebacks before safe restart.",
        "metric_rule": "AST ExceptHandler catching base Exception or omitting exception class.",
        "before_code": "try:\n    charge_card(token)\nexcept:\n    pass",
        "after_code": "try:\n    charge_card(token)\nexcept PaymentGatewayError as err:\n    logger.error('Charge failed: %s', err)\n    raise",
        "display_order": 10,
    },
    {
        "id": "GLOBAL_STATE",
        "name": "Mutable Global State",
        "category": "architecture",
        "severity": "high",
        "confidence": "Measured",
        "what_is_it": "Module-level mutable variables modified across functions via global declarations.",
        "beginner_analogy": "A hallway whiteboard where anyone can erase and overwrite numbers without signing their name.",
        "why_it_hurts": "Creates race conditions, hidden test order dependencies, and unpredictable side effects.",
        "when_its_ok": "Immutable configuration constants loaded once at startup.",
        "metric_rule": "AST Global statement mutating module variables inside function scopes.",
        "before_code": "current_user = None\n\ndef login(user):\n    global current_user\n    current_user = user",
        "after_code": "class SessionContext:\n    def __init__(self):\n        self.current_user = None",
        "display_order": 11,
    },
    {
        "id": "HARDCODED_SECRET",
        "name": "Hardcoded Secret / Token",
        "category": "security",
        "severity": "critical",
        "confidence": "Measured",
        "what_is_it": "Passwords, private API keys, or cloud credentials committed directly inside source code.",
        "beginner_analogy": "Taping your ATM PIN onto your front door on a bright yellow sticky note.",
        "why_it_hurts": "Leaks permanently into git commit history and build artifacts.",
        "when_its_ok": "Never in production code; only synthetic test tokens inside isolated unit tests.",
        "metric_rule": "High-entropy credential patterns matching passwords, AWS keys, Stripe keys, or tokens.",
        "before_code": "DB_PASSWORD = 'super_secret_password'\nAPI_KEY = 'sk_live_example_key'",
        "after_code": "import os\n\nDB_PASSWORD = os.getenv('DB_PASSWORD', '')\nAPI_KEY = os.getenv('API_KEY', '')",
        "display_order": 12,
    },
]

SEED_PIPELINE_STAGES = [
    {
        "id": 1,
        "title": "1. Intake & Security Gate",
        "subtitle": "Sanitization & Bounded Extraction",
        "icon_name": "ShieldCheck",
        "tech": "zipfile, git shallow clone (depth=1), os.path",
        "details": [
            "Path traversal guard: blocks '../' escapes and directory traversal exploits",
            "Automatic exclusions: skips node_modules, .git, venv, binaries, and minified bundles",
            "Deterministic snapshot SHA-256 fingerprinting for tamper-proof history",
            "Zero shell execution from client: incoming requests are strictly parsed data",
        ],
        "viva_note": "Guarantees untrusted zip archives or git repositories cannot escape the sandbox or overwrite server files.",
    },
    {
        "id": 2,
        "title": "2. AST & Metric Engine",
        "subtitle": "Static Abstract Syntax Analysis",
        "icon_name": "Code2",
        "tech": "Python ast visitor, JS parser, McCabe cyclomatic",
        "details": [
            "Generates AST trees without executing the target code (100% static analysis)",
            "Cyclomatic complexity formula: M = E - N + 2P (McCabe 1976)",
            "Token-window duplicate code detector using Rabin-Karp rolling hashes",
            "Module coupling dependency graph builder detecting circular references",
        ],
        "viva_note": "Language parsers inspect source trees purely as data without executing user-submitted scripts.",
    },
    {
        "id": 3,
        "title": "3. Twelve Smell Detectors",
        "subtitle": "Measured vs. Heuristic Classification",
        "icon_name": "FileSearch",
        "tech": "Rule registry, SQLite-backed threshold engine",
        "details": [
            "Deterministic recall across 12 classic architectural & code-smell rules",
            "Measured rules: Long Method, Deep Nesting, Duplicate Code, God Class, Hardcoded Secret",
            "Heuristic rules: Magic Number, Dead Code, Broad Except",
            "Customizable thresholds persisted directly in SQLite engine_settings",
        ],
        "viva_note": "Each finding is transparently labeled as 'Measured' or 'Heuristic' so developers know exact evidence.",
    },
    {
        "id": 4,
        "title": "4. AI Explainability & Diff Engine",
        "subtitle": "Prompt Isolation & Unified Diffs",
        "icon_name": "Sparkles",
        "tech": "Google Gemini API / Offline Rule Engine",
        "details": [
            "Prompt injection containment using boundary delimiters: <<<UNTRUSTED_CODE_DATA_START>>>",
            "Mandatory secret redaction masking passwords and API tokens prior to transmission",
            "JSON schema validation enforcing strict AIProposal structure",
            "Patch scope validator ensuring diff headers only modify the target file boundary",
        ],
        "viva_note": "Swappable provider layer: runs live on Google Gemini when configured or offline via deterministic templates.",
    },
    {
        "id": 5,
        "title": "5. Sandboxed Validation Harness",
        "subtitle": "Truthful Execution Sandbox",
        "icon_name": "Terminal",
        "tech": "py_compile, node --check, pytest in isolated temp workspace",
        "details": [
            "Syntax verification via python -m py_compile and node --check with 10s timeout",
            "Zero arbitrary shell commands allowed from the web browser",
            "Truthfulness rule: codebases without test suites report 'Validation limited', never 'Passed'",
            "Atomic backup snapshots created prior to any file write, enabling 1-click Undo",
        ],
        "viva_note": "Truthfulness is non-negotiable: RefactorMind never fabricates test results or success states.",
    },
    {
        "id": 6,
        "title": "6. Audit Log & Executive Reporting",
        "subtitle": "Decision Trail & Export Engine",
        "icon_name": "Printer",
        "tech": "SQLite, SQLAlchemy, HTML print-to-PDF, CSV & JSON exporters",
        "details": [
            "Normalized Code Health Score: 0-100 scale with A-F grading",
            "Estimated Technical Debt calculation in developer hours",
            "Tamper-evident audit trail recording developer ACCEPT, REJECT, and UNDO decisions",
            "Printable HTML report, structured CSV, and raw JSON export",
        ],
        "viva_note": "Provides reproducible metric deltas and complete audit evidence across repository runs.",
    },
]

SEED_VIVA_QUESTIONS = [
    (
        "Why is RefactorMind 'Review-First' instead of auto-applying refactors?",
        "Automated refactoring tools that silently modify code introduce subtle logic bugs and erode developer trust. RefactorMind guarantees no file is modified without explicit approval, creates an immutable backup snapshot first, and supports 1-click Undo.",
    ),
    (
        "How does RefactorMind detect duplicate code without high CPU overhead?",
        "We normalize source files (stripping whitespace) and hash line windows using Rabin-Karp rolling hashes. Matching hashes across locations identify duplicated blocks in linear time.",
    ),
    (
        "How does the Truthfulness Rule prevent hallucinated validation passes?",
        "RefactorMind inspects the repository snapshot for real test suites (pytest, vitest, *.test.js). If no tests exist, status is reported honestly as 'limited' rather than fabricating a passing result.",
    ),
    (
        "How are prompt injection attacks and secret leaks prevented?",
        "Before passing code to any AI provider, the Secret Redaction engine masks passwords, API keys, and tokens with placeholders, and untrusted source text is wrapped inside strict data-only boundary markers.",
    ),
]


def seed_reference_data_only(db: Session | None = None) -> None:
    """Seeds SQLite reference catalogs and default engine settings if not yet populated."""
    owns_session = db is None
    if db is None:
        db = SessionLocal()
    try:
        if not db.query(AppSetting).filter(AppSetting.id == "default").first():
            has_gemini = bool(os.getenv("GEMINI_API_KEY", "").strip())
            db.add(
                AppSetting(
                    id="default",
                    ai_provider="gemini" if has_gemini else "offline_demo",
                    beginner_mode=True,
                    max_lines_method=50,
                    max_complexity=10,
                    max_nesting_depth=3,
                    max_parameters=5,
                    max_coupling=10,
                    sandbox_timeout_sec=10,
                    exclusions=DEFAULT_EXCLUSIONS,
                )
            )

        if db.query(SampleBenchmark).count() == 0:
            for item in SEED_SAMPLES:
                db.add(SampleBenchmark(**item))

        if db.query(GlossaryTerm).count() == 0:
            for term, definition in SEED_GLOSSARY:
                db.add(GlossaryTerm(term=term, definition=definition))

        if db.query(AntiPatternGuide).count() == 0:
            for item in SEED_ANTI_PATTERNS:
                db.add(AntiPatternGuide(**item))

        if db.query(PipelineStageDoc).count() == 0:
            for item in SEED_PIPELINE_STAGES:
                db.add(PipelineStageDoc(**item))

        if db.query(VivaQuestion).count() == 0:
            for idx, (q, a) in enumerate(SEED_VIVA_QUESTIONS, start=1):
                db.add(VivaQuestion(question=q, answer=a, display_order=idx))

        db.commit()
    finally:
        if owns_session:
            db.close()


def seed_demo_projects_if_empty() -> None:
    """Seeds a minimal, clean set of scanned sample projects in SQLite when projects table is empty."""
    db = SessionLocal()
    try:
        seed_reference_data_only(db)

        if db.query(Project).count() > 0:
            return

        samples_to_seed = [
            ("legacy_shop_py", "Legacy Shop Monolith (Python)", "Starter seeded Python legacy codebase in SQLite"),
            ("legacy_cart_js", "Legacy Cart Module (JavaScript)", "Starter seeded JavaScript legacy codebase in SQLite"),
        ]

        for sample_key, title, desc in samples_to_seed:
            try:
                proj = Project(
                    name=title,
                    description=desc,
                    source_type="sample",
                    source_reference=sample_key,
                )
                db.add(proj)
                db.commit()
                db.refresh(proj)

                snap_dir = TEMP_WORKSPACE_DIR / f"seed_{sample_key}_{proj.id[:8]}"
                scan_res = load_sample_snapshot(sample_key, snap_dir / "sample")

                snap = RepositorySnapshot(
                    project_id=proj.id,
                    snapshot_path=str(snap_dir),
                    hash_manifest=scan_res["manifest"],
                    total_files=scan_res["total_files"],
                    supported_files=scan_res["supported_files"],
                    unsupported_files=scan_res["unsupported_files"],
                    total_lines=scan_res["total_lines"],
                )
                db.add(snap)
                db.commit()
                db.refresh(snap)

                for f_data in scan_res["files"]:
                    db.add(
                        RepositoryFile(
                            snapshot_id=snap.id,
                            path=f_data["path"],
                            language=f_data["language"],
                            lines_of_code=f_data["lines_of_code"],
                            sha256_hash=f_data["sha256_hash"],
                            content=f_data["content"],
                        )
                    )
                db.commit()

                run = AnalysisRun(
                    project_id=proj.id,
                    snapshot_id=snap.id,
                    status="PENDING",
                    progress_pct=0,
                    progress_message="Seed scan queued",
                )
                db.add(run)
                db.commit()
                db.refresh(run)

                db.add(
                    AuditEvent(
                        project_id=proj.id,
                        action="PROJECT_SEEDED",
                        actor="system",
                        details_json={"sample": sample_key, "run_id": run.id},
                    )
                )
                db.commit()

                run_analysis_pipeline_sync(run.id)
            except Exception as e:
                print(f"[WARN] Could not seed sample project '{sample_key}': {e}")
                db.rollback()
    finally:
        db.close()
