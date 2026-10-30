# RefactorMind AI — Project Brief

> **Tagline:** "Scan. Understand. Fix safely."

You are a senior full-stack engineer and product designer. Build "RefactorMind AI": a polished, beginner-friendly web app that scans legacy code, finds anti-patterns, explains them in plain English, proposes safe refactors, and validates them before the developer accepts. Tagline: "Scan. Understand. Fix safely."

This is a B.Tech final-year project that will be shown to professors and judges. It must look and feel like a premium product (think Linear, Vercel, SonarQube) while staying so simple that a first-year student can use it without instructions.

FIRST ACTION: save this entire brief verbatim to docs/PROJECT_BRIEF.md (later tasks will refer to it). Then complete PHASE 1 ONLY (see section 9).

1. CORE PRINCIPLES
- Review-first: AI never edits files silently. Every change is a candidate until the user accepts it. Originals are backed up and Undo always works.
- Evidence-first: every finding shows rule ID, severity, file and line range, measured evidence, and a confidence label: "Measured" (direct metric) or "Heuristic" (interpretation).
- Honest: never fake test results. No tests found means "Validation limited". If AI is unavailable, deterministic results still show and AI is marked unavailable.
- Beginner-first: plain English, tooltips on every technical term, a 3-step flow, helpful empty/loading/error states.
- Deterministic analysis is separate from probabilistic AI. The AI provider is swappable.

2. THE 3-STEP FLOW (the heart of the UX)
Step 1 ADD CODE (Upload ZIP | GitHub URL | Paste a snippet | Try a sample project) -> Step 2 SCAN (animated live progress with plain-English status messages) -> Step 3 REVIEW AND FIX (prioritised findings -> explanation -> diff -> validate -> accept / reject / defer).

3. FEATURES
A. Intake: ZIP upload, public GitHub URL (shallow git clone, never execute repo scripts), paste-a-snippet "Quick Scan" (no project needed), built-in samples. Validate size, file count and extensions; reject path traversal; ignore .git, node_modules, venv, build output and binaries; create an immutable snapshot with a hash manifest; report supported vs unsupported file counts.
B. Languages: Python (built-in ast) and JavaScript/TypeScript (tree-sitter; if it cannot be installed, fall back to a lightweight parser and tell me). Unsupported files are listed, never silently skipped.
C. Metrics: cyclomatic complexity, function length, nesting depth, parameter count, class size, duplication (token-window hashing), coupling (import graph), lines of code.
D. Twelve detectors, each its own module with rule ID, language, configurable thresholds, severity, confidence type, false-positive notes, remediation text, and unit tests with positive and negative fixtures: LONG_METHOD, DEEP_NESTING, DUPLICATE_CODE, GOD_CLASS, COMPLEX_CONDITIONAL, MAGIC_NUMBER, EXCESSIVE_COUPLING, DEAD_CODE, plus extras LONG_PARAMETER_LIST, BROAD_EXCEPT (bare except / empty catch), GLOBAL_STATE, HARDCODED_SECRET (mask the value in the UI).
E. Prioritisation: transparent score from severity, confidence, impact, scope and effort (weights configurable). Sort by severity, file, detector or effort. A "Top 5 Quick Wins" panel shows high-impact, low-effort fixes.
F. Code Health Score 0-100 with grade A-F: penalty per finding (critical 8, high 5, medium 3, low 1, info 0.25) normalised per 1,000 lines of code, clamped to 0-100. Show the formula in an info popover and label it "An indicator, not an absolute measure of quality." Also show Estimated Tech Debt in hours (configurable minutes per finding type).
G. AI layer: provider interface with Gemini API as default (key from .env) plus an OFFLINE DEMO provider (template-based explanations, manual refactor plan, deterministic patch for MAGIC_NUMBER) so the whole app works with no API key. Send the AI only a structured finding, a bounded code excerpt, conventions and a JSON output schema. Validate the response (summary, rationale, steps, risks, affected symbols, optional unified-diff patch). Reject invalid schema; reject patches touching other files; redact secrets; treat repo text as untrusted. Show a consent modal before any code leaves the machine. A "Beginner Mode" toggle rewrites explanations in simple language with a real-life analogy.
H. Diff review: Monaco side-by-side diff, rationale, expected benefit, risks and assumptions, an "Unverified candidate" badge, and buttons Accept (confirm when risky or multi-file) / Reject / Defer / Regenerate. Accept applies to a working copy with a backup; Undo restores it.
I. Validation: copy to a temp workspace; run approved profiles only (syntax check via python -m py_compile or node --check; pytest or npm test if detected; ruff or eslint if available) with timeouts and resource limits. Show each check as passed / failed / skipped / timed out / error. Never show "passed" when there are no tests (show "limited").
J. History and compare: runs per snapshot, trend chart, and run-to-run comparison labelled New / Resolved / Persistent / Removed.
K. Reports: HTML (print-to-PDF styled), CSV and JSON exports with project overview, files scanned, languages, timestamp, counts by severity, evidence, recommendations, decisions, validation outcomes, and known gaps or skipped checks.
L. Visual insights: severity donut, findings-by-detector bars, directory Hotspot Treemap, interactive Dependency/Coupling Graph.
M. Learn Center: one card per anti-pattern with "What is it?", "Why it hurts", a before/after code example and "When it is OK". Glossary tooltips everywhere.
N. Polish: onboarding tour, command palette (Ctrl+K), keyboard shortcuts, dark/light theme, Presentation Mode (press P: bigger type, hidden chrome), audit-log page, settings page (thresholds, AI provider, privacy, exclusions), responsive layout, WCAG AA contrast, visible focus rings.

4. DESIGN SYSTEM (implement in frontend/src/styles/tokens.css)
Dark-first premium developer aesthetic plus a clean light theme. Fonts: Inter (UI) and JetBrains Mono (code). Colours: background #0B1020, surface #111827, elevated #1A2236, border #263049, text #E6EAF2, muted #8B95A9. Brand gradient indigo #6366F1 to teal #2DD4BF. Semantic: critical #F43F5E, high #FB923C, medium #FACC15, low #38BDF8, info #94A3B8, success #22C55E. 14px radius, soft layered shadows, subtle glass cards with 1px borders, 8-point spacing, generous whitespace. Framer Motion micro-interactions (page transitions, count-up numbers, progress shimmer, animated score ring), all respecting prefers-reduced-motion. Lucide icons, Recharts charts. The landing hero shows an animated pipeline: Code > Scan > Explain > Fix > Validate > Report. Every page has skeleton loaders, an empty state with one clear action, and friendly error messages.

5. PAGES
/ (landing) | /app (dashboard) | /app/new (add code) | /app/projects/:id | /app/runs/:id (results) | /app/suggestions/:id (refactor review) | /app/projects/:id/history | /app/learn | /app/settings | /app/audit | /architecture (animated pipeline and module map, for the viva).

6. DATA AND API (built in Phase 2 onward)
Entities: User (local session), Project, RepositorySnapshot, RepositoryFile, AnalysisRun, Finding, Suggestion, ValidationResult, AuditEvent. SQLAlchemy + Alembic; SQLite by default, PostgreSQL via DATABASE_URL. REST: POST/GET /api/projects; POST /api/projects/{id}/snapshots; POST /api/projects/{id}/analysis-runs; GET /api/analysis-runs/{id}; GET /api/analysis-runs/{id}/findings (filters: severity, rule, file, status); GET /api/findings/{id}; POST /api/findings/{id}/suggestions; GET /api/suggestions/{id}; POST /api/suggestions/{id}/decision; POST /api/suggestions/{id}/validations; POST /api/suggestions/{id}/undo; GET /api/validations/{id}; GET /api/projects/{id}/reports/latest; GET /api/projects/{id}/history; POST /api/quick-scan; GET /api/health. Background jobs use an in-process queue with progress polling, designed so Celery/Redis can replace it. OpenAPI docs at /docs.

7. SECURITY
Authentication and project-level authorisation on every project route; no arbitrary shell commands from the browser; path-traversal checks on repos and patches; rate limits and size limits; never return secrets, env vars or raw logs; no stack traces to users; audit every decision.

8. REPOSITORY STRUCTURE
refactormind/ backend/app/{api,core,models,schemas,services/{intake,parsing,metrics,detectors,prioritisation,ai,validation,reporting}} + backend/tests | frontend/ | samples/ (legacy_shop_py and legacy_cart_js: deliberately smelly code with planted, labelled issues) | evaluation/ (labelled fixtures and run_evaluation.py) | docs/ | .agent/rules/ | run.bat | run.sh | docker-compose.yml | .env.example | README.md

9. THIS RUN: PHASE 1 ONLY
Produce the implementation plan and task list first. Then:
1. Save this brief to docs/PROJECT_BRIEF.md.
2. Scaffold the monorepo, install dependencies, and make the dev server run.
3. Build the design tokens and a base UI kit (Button, Card, Badge, Tooltip, Tabs, Drawer, Skeleton, EmptyState, ThemeToggle, SeverityBadge, ScoreRing).
4. Build the landing page, app shell (sidebar, topbar, Ctrl+K palette), Dashboard, New Scan page and Results page, all using realistic mock data from ONE mock-data layer so I can see the whole product on day one.
5. Create the two sample projects with planted issues and a labels file.
6. Write a README with exact run instructions.
7. Verify in the browser: screenshots of landing, dashboard and results in dark and light theme, at 375, 768 and 1440 px widths.
Do NOT build backend logic yet. Stop and summarise when done.

DEFINITION OF DONE: npm run dev works, no console errors, layouts hold at 375/768/1440 px, screenshots attached, README accurate.
