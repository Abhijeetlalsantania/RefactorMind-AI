# RefactorMind AI — Viva & Live Presentation Guide

**Prepared for:** Abhijeet Lalsantania (Roll No: `2415500011`)  
**Group:** 194 — B.Tech Final Year Project, GLA University  
**Tagline:** *"Scan. Understand. Fix safely."*

---

## 1. 30-Second Elevator Pitch (For Examiners)
> "RefactorMind AI is a **review-first** legacy code analysis and refactoring assistant. Unlike blind AI code generators that auto-modify files or hallucinate passing tests, RefactorMind statically parses Python and JavaScript/TypeScript into ASTs, detects 12 architectural code smells with measured evidence, explains them in plain English for beginners, generates minimal single-file unified diffs, validates them in an isolated sandbox with honest test reporting, and guarantees one-click Undo via immutable backups."

---

## 2. Live 5-Minute Demo Script

1. **Start the Full Stack:**
   ```powershell
   .\run.bat
   ```
   Open [http://localhost:5173](http://localhost:5173).
   *(Tip: Press `P` at any time inside `/app` to enter **Presentation Mode** with larger fonts and hidden distraction chrome.)*

2. **Step 1 — Architecture Overview (`/architecture`):**
   - Show the 6-stage pipeline: *Intake & Security Gate -> AST & Metric Engine -> 12 Smell Detectors -> AI Diff Engine -> Sandboxed Validation -> Audit & PDF*.
   - Point out the Examiner FAQ accordion and theoretical citations (McCabe 1976, Fowler 1999, Martin 2002, Campbell 2017).

3. **Step 2 — Multi-Intake Scan (`/app/new`):**
   - Click **"Scan Legacy Shop (Python)"** (`samples/legacy_shop_py`, 1,358 LOC).
   - Point out live asynchronous progress polling (10% -> 100%) and **Quick Snippet** instant inspection.

4. **Step 3 — Results, Health Score & Visual Insights (`/app/runs/:id`):**
   - Highlight the **Code Health Score** (0–100, Grade A–F), **Tech Debt Hours**, **Severity Donut**, **File Hotspot Map**, and **Top 5 Quick Wins**.
   - Emphasize **Measured vs. Heuristic** confidence badges on every finding.
   - Click **Export Report -> Printable HTML / PDF** to show the A4 landscape audit report.

5. **Step 4 — Review-First Diff, Validation & Undo (`/app/suggestions/:id`):**
   - Show the **Monaco Side-by-Side DiffEditor**.
   - Click **Run Sandboxed Validation**: highlight that `py_compile` passes, and because no test suite exists in `legacy_shop_py`, RefactorMind **honestly reports `Validation limited`** — never fabricating a false "Passed".
   - Click **Accept Patch**, then demonstrate **Undo Decision** restoring the exact original file from backup.

6. **Step 5 — History, Learn Center & Audit Trail:**
   - `/app/projects/proj-1/history`: Trend chart + Baseline vs. Target run comparison.
   - `/app/learn`: 12 anti-patterns with beginner analogies and hoverable glossary tooltips.
   - `/app/audit`: Tamper-evident decision ledger with CSV export.

---

## 3. Verification Commands (Prove It Works Live)

| Check | Command | Expected Output |
|---|---|---|
| **Backend Unit, Black-Box & White-Box Tests** | `.\.venv\Scripts\pytest backend/tests -v` | `37 passed` (BB-01..10, WB-01..10, 12 detectors, 5 intake) |
| **Frontend Unit Tests** | `cd frontend && npm test` | All Vitest assertions passing |
| **Reproducible Benchmark Evaluation** | `.\.venv\Scripts\python evaluation/run_evaluation.py` | **100.0% Recall** on `legacy_shop_py` (12/12) and `legacy_cart_js` (11/11) |
| **TypeScript & Production Bundle** | `cd frontend && npm run build` | Zero TS errors, clean `dist/` bundle |

---

## 4. Top 5 Examiner Questions & Answers

1. **Why not auto-apply AI refactorings?**  
   Auto-applying LLM edits to legacy code without human review risks silent regressions. RefactorMind enforces a review-first gate: explicit approval, immutable backup before write, and guaranteed Undo.
2. **What happens if there is no test suite in the uploaded repo?**  
   Per our **Truthfulness Rule**, syntax is checked via `py_compile` / `node --check`, and the test check honestly reports `limited` ("Validation limited: no test suite configured"), never `passed`.
3. **How do you prevent secrets or prompt injections from reaching the AI?**  
   `redaction.py` strips passwords, AWS `AKIA`, Stripe `sk_live_`, and GitHub `ghp_` tokens before any AI call. `prompt_templates.py` wraps untrusted code inside `<<<UNTRUSTED_CODE_DATA_START>>>` delimiters, and `validators.py` enforces strict JSON schema + single-file patch scope.
4. **How do you measure duplicate code?**  
   Using a sliding 6-token window with Rabin-Karp rolling hashes over normalized tokens in `backend/app/services/metrics/duplication.py`.
5. **Can it work completely offline during the viva without internet?**  
   Yes! The **Offline Demo Provider** generates deterministic AST-grounded patches, remediation steps, and beginner analogies with zero external API calls.
