# Changelog

All notable changes to RefactorMind AI are documented in this file.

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
