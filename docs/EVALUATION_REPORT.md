# RefactorMind AI — Benchmark Evaluation Report

> **Generated:** 2026-11-26 08:56 UTC  
> **Command:** `python evaluation/run_evaluation.py`  
> **Truthfulness Note:** All metrics below are **Measured** directly from `samples/legacy_shop_py`, `samples/legacy_cart_js`, and clean negative fixtures.

## 1. Summary Metrics (Planted Benchmarks)

| Benchmark | Language | LOC | Planted Issues | Matched (TP) | Missed (FN) | Recall | Total Findings | Health Score | Grade | Tech Debt | Latency |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| `legacy_shop_py` | PYTHON | 1358 | 12 | 12 | 0 | 100.0% | 77 | 0.0/100 | F | 73.8 hrs | 172.47 ms |
| `legacy_cart_js` | JAVASCRIPT | 1036 | 11 | 11 | 0 | 100.0% | 108 | 0.0/100 | F | 62.2 hrs | 134.38 ms |

## 2. Clean Negative Fixtures (False-Positive Check)

| Fixture | Findings Detected | Health Score | Grade |
|---|---:|---:|---:|
| Clean Python (`clean_module.py`) | 1 | 90.0/100 | A |
| Clean JavaScript (`clean_module.js`) | 1 | 90.0/100 | A |

## 3. Per-Rule Ground-Truth Breakdown

### `legacy_shop_py` (PYTHON)

| Rule ID | Target File | Expected Severity | Status | Detected Line | Confidence |
|---|---|---|---|---:|---|
| `GOD_CLASS` | `shop.py` | critical | **FOUND** | 19 | Measured |
| `LONG_METHOD` | `shop.py` | high | **FOUND** | 38 | Measured |
| `DEEP_NESTING` | `shop.py` | high | **FOUND** | 38 | Measured |
| `MAGIC_NUMBER` | `shop.py` | medium | **FOUND** | 373 | Heuristic |
| `COMPLEX_CONDITIONAL` | `shop.py` | medium | **FOUND** | 261 | Measured |
| `DUPLICATE_CODE` | `utils.py` | medium | **FOUND** | 113 | Measured |
| `BROAD_EXCEPT` | `utils.py` | high | **FOUND** | 88 | Heuristic |
| `GLOBAL_STATE` | `utils.py` | high | **FOUND** | 290 | Heuristic |
| `DEAD_CODE` | `utils.py` | low | **FOUND** | 255 | Heuristic |
| `HARDCODED_SECRET` | `database.py` | critical | **FOUND** | 21 | Heuristic |
| `LONG_PARAMETER_LIST` | `database.py` | medium | **FOUND** | 141 | Measured |
| `EXCESSIVE_COUPLING` | `database.py` | high | **FOUND** | 1 | Measured |

### `legacy_cart_js` (JAVASCRIPT)

| Rule ID | Target File | Expected Severity | Status | Detected Line | Confidence |
|---|---|---|---|---:|---|
| `GOD_CLASS` | `cart.js` | critical | **FOUND** | 14 | Measured |
| `LONG_METHOD` | `cart.js` | high | **FOUND** | 36 | Measured |
| `DEEP_NESTING` | `cart.js` | high | **FOUND** | 36 | Measured |
| `MAGIC_NUMBER` | `cart.js` | medium | **FOUND** | 6 | Heuristic |
| `COMPLEX_CONDITIONAL` | `checkout.js` | medium | **FOUND** | 27 | Measured |
| `DUPLICATE_CODE` | `checkout.js` | medium | **FOUND** | 82 | Measured |
| `HARDCODED_SECRET` | `checkout.js` | critical | **FOUND** | 14 | Heuristic |
| `DEAD_CODE` | `helpers.js` | low | **FOUND** | 129 | Heuristic |
| `BROAD_EXCEPT` | `helpers.js` | high | **FOUND** | 69 | Heuristic |
| `GLOBAL_STATE` | `helpers.js` | high | **FOUND** | 16 | Heuristic |
| `LONG_PARAMETER_LIST` | `helpers.js` | medium | **FOUND** | 22 | Measured |
