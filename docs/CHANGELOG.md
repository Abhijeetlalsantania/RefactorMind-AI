# Changelog

All notable changes to RefactorMind AI are documented in this file.

## [Phase 6] — 2026-11-26

### Added
- **Reproducible Evaluation Harness (`evaluation/run_evaluation.py`)**:
  - Evaluates detector recall, latency, Code Health Score, and Tech Debt against `samples/legacy_shop_py` (100.0% recall, 12/12, 172.47 ms), `samples/legacy_cart_js` (100.0% recall, 11/11, 134.38 ms), and clean negative fixtures.
  - Generates structured artifacts: `evaluation/evaluation_results.json` and `docs/EVALUATION_REPORT.md`.
- **Frontend Unit Test Suite (`Vitest`) & E2E Verification**:
  - Installed `vitest` and `jsdom`, added `"test": "vitest run"` to `frontend/package.json`.
  - Created `frontend/src/lib/__tests__/api-client.test.ts` (5 passing tests).
  - Created `frontend/scripts/verify_phase6.js` for automated browser verification with zero uncaught page errors.
- **Launch Script Hardening**:
  - Updated `run.bat` and `run.sh` to launch both the FastAPI backend (`:8000`) and Vite frontend (`:5173`) together.
- **Final Documentation & Viva Presentation Kit**:
  - Created `docs/VIVA_GUIDE.md` with 5-minute live demo script, verification table, and top examiner Q&A.
  - Updated `README.md` with full 6-phase completion status, measured benchmark results, and test commands.

## [Phase 5] — 2026-11-26

### Added
- **Run History & Health Progression Trends**:
  - Connected `HistoryPage.tsx` to the real `/api/projects/{id}/history` endpoint.
  - Interactive Recharts LineChart displaying chronological Code Health Score (0-100) and Tech Debt (hours) progression across snapshots.
  - Interactive Run Comparison engine wired to `/api/analysis-runs/compare`, calculating health deltas, resolved code smells, and new issues between baseline and target runs.
- **Executive Report Exporters & Print-to-PDF**:
  - Implemented `/api/analysis-runs/{run_id}/report` supporting JSON, CSV, and printable HTML formats.
  - Printable HTML report styled with `@page { size: A4 landscape; }`, metric cards, student/viva attribution badge, and one-click `window.print()` trigger.
  - One-click report download triggers on `ResultsPage.tsx` and `HistoryPage.tsx`.
- **Anti-Pattern Knowledge Base & Pedagogy**:
  - Built comprehensive `LearnPage.tsx` covering all 12 planted legacy code smells.
  - Interactive technical glossary tooltips explaining Cyclomatic Complexity, Cognitive Complexity, Guard Clauses, Single Responsibility, and Truthful Validation.
  - Before vs. After refactoring diff panels and beginner-first real-world analogies.
- **Engine Settings & Workspace Configuration**:
  - Built `SettingsPage.tsx` supporting AI provider switching (Google Gemini API vs. zero-network Offline Demo Provider).
  - Configurable AST detector thresholds for Long Method lines, Cyclomatic Complexity, Nesting Depth, Long Parameter List, and Coupling fan-out.
  - Repository exclusion pattern manager (glob filters for `node_modules/**`, `.git/**`, `venv/**`, etc.).
  - Privacy safeguards (mandatory token redaction, local sandbox timeouts).
- **Security & Decision Audit Log**:
  - Built `AuditPage.tsx` wired to `/api/audit` recording all scans, AI proposals, patch reviews, and sandbox executions.
  - Search filter by action, operator, and keyword, with detailed JSON payload inspector.
  - One-click Audit Trail CSV export.
- **Interactive Onboarding Tour & Keyboard Shortcuts**:
  - Created `OnboardingTour.tsx` introducing Review-First Safety, Multi-Intake, 12 Detectors, and Presentation Mode.
  - Created `KeyboardShortcutsModal.tsx` triggerable via `?` (Shift + /), documenting hotkeys (`P`, `Ctrl+K`, `?`, `D`, `N`, `L`, `A`, `S`, `Esc`).
  - Added global single-key navigation across the app shell.
- **Presentation Mode & Architecture Viva Blueprint**:
  - Press `P` toggles Presentation Mode: larger typography, hidden distraction chrome, and high-contrast presentation mode for academic evaluations.
  - Created interactive 6-stage execution pipeline on `/architecture` with animated nodes, examiner defense notes, theoretical foundations (McCabe, Fowler, Martin, Campbell), and viva FAQ accordion.
- **Visual Polish & Accessibility**:
  - Keyboard focus rings (`:focus-visible`) across all interactive buttons, cards, and inputs.
  - Support for `prefers-reduced-motion` and dark/light theme tokens.
- **Testing & Verification**:
  - 37 passing pytest tests across detectors, intake security, blackbox cases (BB-01 to BB-10), and whitebox cases (WB-01 to WB-10).
  - Automated browser verification script `verify_phase5.js` capturing 9 live verification screenshots.

## [Phase 4] — 2026-11-26

### Added
- **AI Refactoring Layer**:
  - Abstract AI provider interface (`BaseAIProvider`, `AIProposal`).
  - Offline Demo Provider (`offline_provider.py`) with deterministic unified diffs, remediation steps, and real-world beginner analogies for all 12 smells.
  - Google Gemini API provider (`gemini_provider.py`) with automatic fallback to offline demo.
- **Safety, Redaction & Sandbox Validation**:
  - Secret redaction engine (`redaction.py`) masking passwords, Stripe keys, GitHub tokens, AWS keys, and high-entropy bearer tokens before AI transmission.
  - Prompt injection containment delimiters (`<<<UNTRUSTED_CODE_DATA_START>>>`).
  - Strict JSON schema validation (`validators.py`) and patch scope validator ensuring diffs only touch target files.
  - Sandboxed validation runner (`runner.py`) running `py_compile` / `node --check` with 10s process timeouts.
  - Truthfulness Rule: returns `outcome: "limited"` when no test suite is configured, never fabricating false passes.
  - Immutable file backup snapshot and atomic Undo engine (`restore_file_from_backup`).
- **White-Box Test Suite (WB-01 to WB-10)**:
  - 10 automated pytest tests in `backend/tests/test_whitebox.py`.

## [Phase 3] — 2026-10-31

### Added
- **Live Engine UI Integration**: Connected React + TypeScript UI directly to the FastAPI REST backend engine.
- **Vite Reverse Proxy**: Configured Vite development server with `/api` reverse proxy to port 8000 for seamless cross-origin requests.
- **Intake Pipeline & Live Polling**:
  - Implemented real asynchronous analysis polling in `NewScanPage.tsx` with dynamic progress percentage (10% to 100%) and stage descriptions.
  - Connected Sample Project analysis (`legacy_shop_py` & `legacy_cart_js`), ZIP upload, and GitHub clone to the real backend.
  - Implemented instant Quick Snippet inspection with direct findings and Code Health feedback.
- **Dynamic Results & Visual Insights**:
  - Connected `ResultsPage.tsx` to live backend runs and findings database.
  - Live Severity Donut chart using Recharts for critical, high, medium, low distributions.
  - Top Findings by Detector horizontal bar chart.
  - File Smells Hotspot Map clustering detected issues across codebase files.
  - Interactive Module Coupling overview highlighting efferent and afferent metrics.
  - Top 5 Quick Wins panel with one-click navigation to refactor proposals.
  - Integrated Monaco Code Viewer with `/api/findings/:id/snippet` to display targeted source AST excerpts with line markers.
  - Direct links to print-ready HTML report, CSV spreadsheet, and raw machine JSON payload.
- **Interactive Refactor Review**:
  - Connected `SuggestionReviewPage.tsx` to live finding suggestions.
  - Monaco side-by-side DiffEditor comparing original source code with proposed refactoring candidate.
  - Sandboxed validation runner and reversible decision workflow (Accept, Reject, Defer, Undo).
- **Dashboard Synchronization**:
  - Connected `DashboardPage.tsx` to fetch persistent projects, calculate real health scores, and surface active Quick Wins.
- **End-to-End Automated Browser Verification**:
  - Built `frontend/scripts/verify_phase3.js` using Puppeteer and Microsoft Edge to execute and record the complete happy-path workflow with live screenshots.

## [Phase 2] — 2026-10-30

### Added
- **FastAPI Backend Engine**: Full RESTful architecture with modular structure (`backend/app/{api,core,models,schemas,services}`).
- **Database Architecture**: SQLite by default (PostgreSQL-ready via `DATABASE_URL`) with SQLAlchemy models for `Project`, `RepositorySnapshot`, `RepositoryFile`, `AnalysisRun`, `Finding`, `Suggestion`, `ValidationResult`, and `AuditEvent`.
- **Intake Pipeline & Security Validators**:
  - Safe ZIP upload handler with Zip-Slip path traversal defense, archive corruption handling, decompression bomb guards, and empty repository checks.
  - Public GitHub shallow clone runner with sanitized URL validation.
  - Quick Snippet analyzer and built-in sample loader.
  - File discovery scanner generating sha256 hash manifests and categorizing supported vs. unsupported files.
- **Language Parsers & Metrics**:
  - Python AST parser utilizing standard library `ast` for symbol extraction, cyclomatic complexity, nesting depth, and dead code.
  - Structural pure-Python JavaScript/TypeScript parser handling multi-line conditionals, classes, methods, and uncalled/superseded routines.
  - Sliding token-window line-hash code duplication engine.
  - Module dependency analyzer calculating efferent/afferent coupling and circular dependency cycles.
- **The 12 Anti-Pattern Detectors**:
  - `LONG_METHOD`, `DEEP_NESTING`, `DUPLICATE_CODE`, `GOD_CLASS`
  - `COMPLEX_CONDITIONAL`, `MAGIC_NUMBER`, `EXCESSIVE_COUPLING`, `DEAD_CODE`
  - `LONG_PARAMETER_LIST`, `BROAD_EXCEPT`, `GLOBAL_STATE`, `HARDCODED_SECRET` (with secret value masking in evidence).
- **Prioritisation, Health Score & In-Process Queue**:
  - Code Health Score calculation (0-100, Grade A-F) normalized per 1,000 LOC with visible formula.
  - Estimated technical debt hours based on severity-weighted effort.
  - Top 5 Quick Wins extractor ranking high impact against low effort.
  - Threaded in-process background task queue with live progress polling (0–100%).
- **Reporting & Exporters**:
  - Export capabilities in JSON, CSV, and printable executive HTML formats.
- **Testing & Verification**:
  - 27 automated pytest tests covering all 12 detectors with positive and negative fixtures, intake validation security, and black-box test cases BB-01 to BB-10.
  - Benchmark evaluation on `samples/legacy_shop_py` and `samples/legacy_cart_js` achieving 100% recall on planted issues.
- **Typed Frontend Client**: Added type-safe API client in `frontend/src/lib/api-client.ts`.

## [Phase 1] — 2026-10-30

### Added
- **Monorepo Scaffold**: Structured full monorepo with `frontend/`, `backend/`, `samples/`, `evaluation/`, and `docs/`.
- **Design Tokens System**: Authored `frontend/src/styles/tokens.css` as the single source of truth implementing dark/light palettes, 14px radius, soft layered shadows, brand gradients, and semantic severity tokens. Fully compliant with `prefers-reduced-motion`.
- **UI Kit**: Built 11 production-grade components: `Button`, `Card`, `Badge`, `Tooltip`, `Tabs`, `Drawer`, `Skeleton`, `EmptyState`, `ThemeToggle`, `SeverityBadge`, and animated `ScoreRing`.
- **Mock Data Layer**: Built `src/lib/mock-data.ts` unifying mock projects, analysis runs, findings, suggestions, audit trails, and anti-pattern tutorials into a single type-safe store.
- **Pages**:
  - `/` Landing page with animated 6-step safe pipeline: Code > Scan > Explain > Fix > Validate > Report.
  - `/app` Engineering Dashboard with KPI metrics, recent projects, and Top 5 Quick Wins.
  - `/app/new` 3-Step Add Code intake supporting ZIP upload, GitHub shallow clone, Quick Snippet, and built-in samples.
  - `/app/runs/:id` Findings results page with Monaco code inspector, visual insights distribution, and print-ready executive report.
  - `/app/suggestions/:id` Refactor review with Monaco side-by-side diff, sandboxed compiler verification simulation, and undoable decisions.
  - `/app/learn` Anti-pattern interactive encyclopedia with before/after comparisons and trade-offs.
  - `/app/audit` Chronological decision and verification audit trail.
  - `/app/settings` Engine controls for AI provider selection (Offline Demo vs Gemini) and detector thresholds.
  - `/architecture` Academic viva system pipeline and module blueprint.
- **Planted Sample Benchmarks**:
  - `samples/legacy_shop_py` with 12 planted smells (`shop.py`, `utils.py`, `database.py`) and ground-truth `labels.json`.
  - `samples/legacy_cart_js` with 10 planted anti-patterns (`cart.js`, `checkout.js`, `helpers.js`) and ground-truth `labels.json`.
- **Evaluation Runner**: `evaluation/run_evaluation.py` fixture loader.
- **Run scripts**: `run.bat` and `run.sh` for one-click startup.
