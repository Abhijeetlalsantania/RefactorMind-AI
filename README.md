# 🧠 RefactorMind AI

> **"Scan. Understand. Fix safely."**
> A review-first legacy-code analysis and refactoring assistant for developers, students, and engineering leads.

RefactorMind AI inspects legacy Python and JavaScript/TypeScript codebases, identifies architectural anti-patterns, translates technical smells into plain English with real-life analogies, proposes non-destructive refactoring diffs, and validates them in an isolated sandbox before any change is accepted.

---

## ⚡ Quick Start

### Prerequisites
- **Node.js**: v18+ (tested on Node.js v26.13.0 LTS)
- **npm**: v9+ (or pnpm/yarn)
- **Python**: 3.11+ (for backend and evaluation suite)

### 1. Launch Frontend (Phase 1)
```bash
# Clone or navigate to the repository
cd refactormind/frontend

# Install dependencies (if not already installed)
npm install

# Start Vite development server
npm run dev
```

The application will be live at:
👉 **`http://localhost:5173`**

Or simply run:
- **Windows**: `run.bat`
- **Linux / macOS**: `./run.sh`

---

## 🧭 Key Routes

| Route | Page Name | Description |
|---|---|---|
| `/` | **Landing Page** | Animated 6-step pipeline hero, feature grid, and quick links |
| `/app` | **Dashboard** | Scanned codebases, health scores, and **Top 5 Quick Wins** |
| `/app/new` | **New Scan** | 3-step intake: ZIP upload, GitHub URL, Quick Snippet, or Sample Projects |
| `/app/runs/run-101` | **Analysis Results** | Interactive findings list, severity filters, and Monaco code inspector |
| `/app/suggestions/find-1` | **Diff Review** | Side-by-side Monaco diff, sandboxed compiler check, Accept/Reject/Undo |
| `/app/learn` | **Learn Center** | Anti-pattern guide with "What is it?", "Why it hurts", and Before/After code |
| `/app/audit` | **Audit Trail** | Tamper-evident record of all analysis runs and developer decisions |
| `/app/settings` | **Settings** | Offline Demo vs Gemini API provider toggle, detector thresholds |
| `/architecture` | **Architecture Viva** | Interactive pipeline diagram and module blueprint for evaluators |

---

## 💎 Design System & Tokens

RefactorMind utilizes a single source of truth for all styling:
- **`frontend/src/styles/tokens.css`**
- **Dark Mode Primary Palette**: `#0B1020` (Background), `#111827` (Surface), `#1A2236` (Elevated), `#263049` (Border), `#E6EAF2` (Text)
- **Brand Gradient**: Indigo (`#6366F1`) to Teal (`#2DD4BF`)
- **Semantic Severity**:
  - `Critical`: `#F43F5E`
  - `High`: `#FB923C`
  - `Medium`: `#FACC15`
  - `Low`: `#38BDF8`
  - `Info`: `#94A3B8`
- **Typography**: Inter (UI) & JetBrains Mono (Code)
- **Accessibility**: Strict compliance with `prefers-reduced-motion` and WCAG AA contrast.

---

## 📦 Planted Sample Codebases

RefactorMind includes two intentionally messy legacy codebases with ground truth benchmark annotations:

1. **`samples/legacy_shop_py/`** (Python, 1,217 LOC)
   - `shop.py`: 600-line God Class `ShopManager`, 334-line `process_order`, 5-level deep nesting, magic numbers.
   - `utils.py`: 82% duplicate validation functions, broad `except: pass`, shared global mutable config dict.
   - `database.py`: Hardcoded database password & API token, 9-parameter functions, tight circular coupling.
   - `labels.json`: Ground truth dataset for detector evaluation.

2. **`samples/legacy_cart_js/`** (JavaScript, 904 LOC)
   - `cart.js`: Monolithic `CartManager`, 160-line `calculateTotal`, magic numbers.
   - `checkout.js`: 5-condition boolean ternaries, duplicate shipping calculations, hardcoded API key.
   - `helpers.js`: Empty catch suppression, dead code formatters, mutable `window.appConfig`.
   - `labels.json`: Ground truth dataset.

Run benchmark evaluation:
```bash
python evaluation/run_evaluation.py
```

---

## 📋 Phase Roadmap

- [x] **Phase 1: Project Scaffold, Design Tokens, Base UI Kit, and Prototype Navigation**
- [ ] **Phase 2: FastAPI Backend, SQLite Models, Ingestion & Snapshot Manifests**
- [ ] **Phase 3: Deterministic AST Metrics Engine & 12 Anti-Pattern Detectors**
- [ ] **Phase 4: AI Explainability Layer (Gemini API & Offline Demo Provider)**
- [ ] **Phase 5: Sandbox Validation Harness, Reports Export & Final Polish**
