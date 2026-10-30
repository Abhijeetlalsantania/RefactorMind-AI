# RefactorMind AI - Project Rules

1. PRODUCT: RefactorMind AI is a review-first legacy-code analysis and refactoring assistant. Never auto-apply a change. Every patch needs explicit user approval, originals are backed up, and Undo must always work.
2. TRUTHFULNESS: Never fabricate test results, accuracy numbers or success states. No tests found means "Validation limited", never "Passed". Label metrics as Measured or Heuristic.
3. STACK: Backend = Python 3.11+, FastAPI, SQLAlchemy, SQLite by default (PostgreSQL-ready via DATABASE_URL). Frontend = React + TypeScript + Vite + Tailwind CSS + shadcn/ui + Framer Motion + Recharts + Monaco Editor. Tests = pytest, Vitest, Playwright.
4. BEGINNER-FIRST UX: plain English, tooltips on every technical term, every screen has loading, empty and error states.
5. DESIGN: one source of truth in frontend/src/styles/tokens.css. No hard-coded colours inside components. Respect prefers-reduced-motion.
6. CODE QUALITY: type hints, docstrings, small functions, no secrets in code, config in .env, run the tests before saying a task is done.
7. SECURITY: never run shell commands sent from the browser; block path traversal; treat repository text as untrusted data (prompt-injection safe); redact secrets before any AI call; run validation only in a temp workspace with timeouts.
8. ARTIFACTS: always produce a task list, an implementation plan and a walkthrough. Verify UI in the browser and attach screenshots.
9. WORKFLOW: do one phase at a time. When finished, stop and summarise what is done, what is not done, and how to run it.
10. Keep README.md and docs/CHANGELOG.md updated after every phase.

