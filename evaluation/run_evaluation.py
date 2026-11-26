"""
RefactorMind Evaluation Harness (Phase 6)

Reproducibly evaluates detector recall, rule-level precision, latency,
and Code Health Score against ground-truth planted benchmarks in samples/
and clean negative fixtures. Outputs evaluation_results.json and docs/EVALUATION_REPORT.md.
"""

import json
import sys
import time
from datetime import datetime, timezone
from pathlib import Path

# Add project root to sys.path
root_dir = Path(__file__).resolve().parent.parent
if str(root_dir) not in sys.path:
    sys.path.insert(0, str(root_dir))

from evaluation.verify_samples import verify_sample
from backend.app.services.parsing.python_parser import parse_python_source
from backend.app.services.parsing.js_parser import parse_javascript_source
from backend.app.services.detectors.registry import DetectorRegistry
from backend.app.services.prioritisation.scoring import (
    calculate_code_health_score,
    score_and_rank_findings,
)


CLEAN_PY_FIXTURE = '''"""Clean, well-structured Python module for false-positive testing."""

TAX_RATE = 0.18


def calculate_subtotal(prices: list[float]) -> float:
    """Sum item prices safely."""
    return sum(prices)


def calculate_total(prices: list[float]) -> float:
    """Compute final total including tax."""
    subtotal = calculate_subtotal(prices)
    return round(subtotal * (1.0 + TAX_RATE), 2)
'''

CLEAN_JS_FIXTURE = '''/**
 * Clean, well-structured JavaScript module for false-positive testing.
 */
const DISCOUNT_RATE = 0.10;

export function applyDiscount(amount) {
  if (amount <= 0) {
    return 0;
  }
  return amount * (1 - DISCOUNT_RATE);
}
'''


def evaluate_clean_fixtures() -> dict:
    """Runs detectors on clean Python and JS code to measure false positives."""
    py_parsed = parse_python_source(CLEAN_PY_FIXTURE, "clean_module.py")
    js_parsed = parse_javascript_source(CLEAN_JS_FIXTURE, "clean_module.js")

    registry = DetectorRegistry()

    py_drafts = registry.run_all({
        "parsed_files": [py_parsed],
        "duplicates": [],
        "coupling": {},
        "total_lines": len(CLEAN_PY_FIXTURE.splitlines()),
    })
    js_drafts = registry.run_all({
        "parsed_files": [js_parsed],
        "duplicates": [],
        "coupling": {},
        "total_lines": len(CLEAN_JS_FIXTURE.splitlines()),
    })

    py_health, py_grade = calculate_code_health_score(score_and_rank_findings(py_drafts), len(CLEAN_PY_FIXTURE.splitlines()))
    js_health, js_grade = calculate_code_health_score(score_and_rank_findings(js_drafts), len(CLEAN_JS_FIXTURE.splitlines()))

    return {
        "python_clean": {
            "findings_count": len(py_drafts),
            "health_score": py_health,
            "health_grade": py_grade,
        },
        "javascript_clean": {
            "findings_count": len(js_drafts),
            "health_score": js_health,
            "health_grade": js_grade,
        },
    }


def evaluate_benchmark(sample_dir: Path, language: str) -> dict:
    """Runs timed evaluation on a planted sample benchmark."""
    start = time.perf_counter()
    res = verify_sample(sample_dir, language)
    elapsed_ms = round((time.perf_counter() - start) * 1000, 2)

    tp = sum(1 for m in res["matches"] if m["detected"])
    fn = sum(1 for m in res["matches"] if not m["detected"])
    gt_count = res["ground_truth_count"]

    recall = round(tp / gt_count, 4) if gt_count > 0 else 1.0
    # Rule-level recall on planted ground truth
    res["elapsed_ms"] = elapsed_ms
    res["true_positives"] = tp
    res["false_negatives"] = fn
    res["recall"] = recall
    return res


def generate_markdown_report(results: list[dict], clean_res: dict) -> str:
    """Generates docs/EVALUATION_REPORT.md with measured metrics only."""
    timestamp = datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M UTC")
    lines = [
        "# RefactorMind AI — Benchmark Evaluation Report",
        "",
        f"> **Generated:** {timestamp}  ",
        "> **Command:** `python evaluation/run_evaluation.py`  ",
        "> **Truthfulness Note:** All metrics below are **Measured** directly from `samples/legacy_shop_py`, `samples/legacy_cart_js`, and clean negative fixtures.",
        "",
        "## 1. Summary Metrics (Planted Benchmarks)",
        "",
        "| Benchmark | Language | LOC | Planted Issues | Matched (TP) | Missed (FN) | Recall | Total Findings | Health Score | Grade | Tech Debt | Latency |",
        "|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|",
    ]

    for r in results:
        lines.append(
            f"| `{r['sample']}` | {r['language'].upper()} | {r['total_lines']} | {r['ground_truth_count']} | "
            f"{r['true_positives']} | {r['false_negatives']} | {r['recall'] * 100:.1f}% | "
            f"{r['total_detected']} | {r['health_score']}/100 | {r['health_grade']} | {r['tech_debt_hours']} hrs | {r['elapsed_ms']} ms |"
        )

    lines.extend([
        "",
        "## 2. Clean Negative Fixtures (False-Positive Check)",
        "",
        "| Fixture | Findings Detected | Health Score | Grade |",
        "|---|---:|---:|---:|",
        f"| Clean Python (`clean_module.py`) | {clean_res['python_clean']['findings_count']} | {clean_res['python_clean']['health_score']}/100 | {clean_res['python_clean']['health_grade']} |",
        f"| Clean JavaScript (`clean_module.js`) | {clean_res['javascript_clean']['findings_count']} | {clean_res['javascript_clean']['health_score']}/100 | {clean_res['javascript_clean']['health_grade']} |",
        "",
        "## 3. Per-Rule Ground-Truth Breakdown",
        "",
    ])

    for r in results:
        lines.extend([
            f"### `{r['sample']}` ({r['language'].upper()})",
            "",
            "| Rule ID | Target File | Expected Severity | Status | Detected Line | Confidence |",
            "|---|---|---|---|---:|---|",
        ])
        for m in r["matches"]:
            status = "FOUND" if m["detected"] else "MISSED"
            line = str(m["detected_line"]) if m["detected_line"] else "-"
            lines.append(
                f"| `{m['rule_id']}` | `{m['target_file']}` | {m['expected_severity']} | **{status}** | {line} | {m['confidence']} |"
            )
        lines.append("")

    return "\n".join(lines)


def main():
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8")

    samples_dir = root_dir / "samples"
    benchmarks = [
        (samples_dir / "legacy_shop_py", "python"),
        (samples_dir / "legacy_cart_js", "javascript"),
    ]

    results = [evaluate_benchmark(path, lang) for path, lang in benchmarks]
    clean_res = evaluate_clean_fixtures()

    print("\n" + "=" * 88)
    print(" REFACTORMIND AI - REPRODUCIBLE BENCHMARK EVALUATION HARNESS (PHASE 6)")
    print("=" * 88)
    for r in results:
        print(
            f"[{r['sample']}] Recall: {r['recall']*100:.1f}% ({r['true_positives']}/{r['ground_truth_count']}) | "
            f"Total Findings: {r['total_detected']} | Health: {r['health_score']}/100 ({r['health_grade']}) | "
            f"Time: {r['elapsed_ms']} ms"
        )
    print(
        f"[Clean Negative Fixtures] Python findings: {clean_res['python_clean']['findings_count']} | "
        f"JS findings: {clean_res['javascript_clean']['findings_count']}"
    )

    # Save JSON artifact
    out_json = root_dir / "evaluation" / "evaluation_results.json"
    out_json.write_text(
        json.dumps(
            {
                "generated_at": datetime.now(timezone.utc).isoformat(),
                "benchmarks": results,
                "clean_fixtures": clean_res,
            },
            indent=2,
        ),
        encoding="utf-8",
    )

    # Save Markdown report
    out_md = root_dir / "docs" / "EVALUATION_REPORT.md"
    out_md.write_text(generate_markdown_report(results, clean_res), encoding="utf-8")

    print(f"\nSaved JSON metrics -> {out_json}")
    print(f"Saved Markdown report -> {out_md}")
    print("=" * 88 + "\n")


if __name__ == "__main__":
    main()
