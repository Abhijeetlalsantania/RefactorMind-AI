# 🧠 RefactorMind AI

> **"Scan. Understand. Fix safely."**  
> A review-first legacy-code analysis and refactoring assistant for developers, students, and engineering leads.  
> *Prepared for Abhijeet Lalsantania (`2415500011`), Group 194, GLA University.*

RefactorMind AI inspects legacy Python and JavaScript/TypeScript codebases, identifies 12 architectural anti-patterns with **Measured vs. Heuristic** confidence labels, translates technical smells into plain English with real-life analogies, proposes minimal single-file unified diffs, and validates them in an isolated sandbox before any change is accepted.

---

## ⚡ Quick Start (Full Stack)

### Prerequisites
- **Node.js**: v18+ (tested on Node.js v26.13.0 LTS)
- **npm**: v9+
- **Python**: 3.11+ (tested on Python 3.13.1)

### One-Click Launch (Backend + Frontend)
- **Windows**: `.\run.bat` (launches FastAPI on `:8000` and Vite on `:5173`)
- **Linux / macOS**: `./run.sh`

Or manually:
```bash
# Terminal 1: Backend (from repo root)
.venv\Scripts\python -m uvicorn backend.app.main:app --host 127.0.0.1 --port 8000

# Terminal 2: Frontend
cd frontend
npm install
npm run dev
```

- **Frontend UI:** `http://localhost:5173`
- **FastAPI Swagger Docs:** `http://localhost:8000/docs`

---

## 🧭 Key Routes

| Route | Page Name | Description |
|---|---|---|
| `/` | **Landing Page** | Animated 6-step pipeline hero, feature grid, and quick links |
| `/app` | **Dashboard** | Scanned codebases, health scores, and **Top 5 Quick Wins** |
| `/app/new` | **New Scan** | 4 intake options: Sample Projects, ZIP upload, GitHub URL, or Quick Snippet |
| `/app/runs/:id` | **Analysis Results** | Score ring, Severity Donut, Hotspot Map, Coupling Graph, Monaco AST inspector, & Reports |
| `/app/suggestions/:id` | **Diff Review** | Side-by-side Monaco diff, Beginner Mode analogies, sandbox validation, Accept/Reject/Undo |
| `/app/projects/:id/history` | **Run History** | Recharts Health/Debt trend chart and Baseline vs. Target run comparison |
| `/app/learn` | **Learn Center** | All 12 anti-patterns with analogies, glossary tooltips, and Before/After code |
| `/app/audit` | **Audit Trail** | Tamper-evident record of all scans and developer decisions with CSV export |
| `/app/settings` | **Settings** | Offline Demo vs. Gemini API toggle, detector thresholds, and glob exclusions |
| `/architecture` | **Architecture Viva** | Interactive 6-stage pipeline blueprint, examiner Q&A, and literature citations |

---

## 🧪 Testing & Benchmark Evaluation

| Suite | Command | Coverage |
|---|---|---|
| **Backend Pytest** | `.\.venv\Scripts\pytest backend/tests -v` | **37 tests**: 12 detectors, 5 intake security, BB-01..BB-10, WB-01..WB-10 |
| **Frontend Vitest** | `cd frontend && npm test` | Utility and API client unit tests |
| **Production Build** | `cd frontend && npm run build` | TypeScript check (`tsc -b`) + Vite bundle |
| **Benchmark Harness** | `.\.venv\Scripts\python evaluation/run_evaluation.py` | Reproducible recall/latency on `samples/` -> [`docs/EVALUATION_REPORT.md`](docs/EVALUATION_REPORT.md) |

### Measured Benchmark Results (`evaluation/run_evaluation.py`)
| Benchmark | Language | LOC | Planted Issues | Recall | Latency |
|---|---|---:|---:|---:|---:|
| `samples/legacy_shop_py` | Python | 1,358 | 12 | **100.0% (12/12)** | 172.47 ms |
| `samples/legacy_cart_js` | JavaScript | 1,036 | 11 | **100.0% (11/11)** | 134.38 ms |

---

## 💎 Design System & Safety Guarantees

- **Design Tokens:** Single source of truth in `frontend/src/styles/tokens.css` with dark/light themes, `:focus-visible` rings, and `prefers-reduced-motion` support.
- **Review-First Safety:** Never auto-applies patches. Backups are created before any write, and Undo restores the exact original file.
- **Truthfulness Rule:** Never fabricates test results; repositories without tests report `Validation limited`.
- **Prompt & Secret Security:** Redacts passwords, AWS, Stripe, and GitHub tokens before AI calls; wraps repository code in untrusted-data delimiters; validates JSON schema and single-file patch scope.

---

## 📋 Phase Roadmap

- [x] **Phase 1:** Project Scaffold, Design Tokens, Base UI Kit, and Prototype Navigation
- [x] **Phase 2:** FastAPI Backend, SQLite Models, Ingestion, AST Metrics & 12 Detectors
- [x] **Phase 3:** Live API Integration, Visual Insights, Monaco Inspector & Polling
- [x] **Phase 4:** AI Layer (Gemini & Offline Demo), Secret Redaction, Sandboxed Validation & Undo
- [x] **Phase 5:** Run History & Comparison, HTML/CSV/JSON Reports, Learn Center, Audit, Tour & Presentation Mode
- [x] **Phase 6:** Reproducible Evaluation Harness, Frontend Vitest Suite, Launch Hardening & Viva Kit
