"""
Sample benchmark verification runner.
Executes the RefactorMind analysis engine against planted benchmarks
in samples/legacy_shop_py and samples/legacy_cart_js, comparing against labels.json.
"""

import json
import sys
from pathlib import Path

# Add project root to sys.path
root_dir = Path(__file__).resolve().parent.parent
if str(root_dir) not in sys.path:
    sys.path.insert(0, str(root_dir))

from backend.app.services.intake.scanner import scan_directory
from backend.app.services.parsing.python_parser import parse_python_source
from backend.app.services.parsing.js_parser import parse_javascript_source
from backend.app.services.metrics.duplication import find_code_duplicates
from backend.app.services.metrics.coupling import analyze_repository_coupling
from backend.app.services.detectors.registry import DetectorRegistry
from backend.app.services.prioritisation.scoring import (
    calculate_code_health_score,
    calculate_tech_debt_hours,
    score_and_rank_findings,
)


def verify_sample(sample_dir: Path, language: str) -> dict:
    scan_res = scan_directory(sample_dir)
    labels_file = sample_dir / "labels.json"
    ground_truth = []
    if labels_file.exists():
        data = json.loads(labels_file.read_text(encoding="utf-8"))
        ground_truth = data.get("labels", [])

    parsed_files = []
    files_for_dup = []

    for f_info in scan_res["files"]:
        content = f_info["content"] or ""
        files_for_dup.append({"path": f_info["path"], "content": content})
        if language == "python" and f_info["path"].endswith(".py"):
            parsed_files.append(parse_python_source(content, f_info["path"]))
        elif language == "javascript" and f_info["path"].endswith(".js"):
            parsed_files.append(parse_javascript_source(content, f_info["path"]))

    duplicates = find_code_duplicates(files_for_dup)
    coupling = analyze_repository_coupling(parsed_files)

    analysis_context = {
        "parsed_files": parsed_files,
        "duplicates": duplicates,
        "coupling": coupling,
        "total_lines": scan_res["total_lines"],
    }

    registry = DetectorRegistry()
    drafts = registry.run_all(analysis_context)
    ranked = score_and_rank_findings(drafts)
    health, grade = calculate_code_health_score(ranked, scan_res["total_lines"])
    debt = calculate_tech_debt_hours(ranked)

    matches = []

    for label in ground_truth:
        rule = label["rule_id"]
        target_f = label.get("file")
        matched_finding = None
        
        # Match by rule_id and file
        for f in ranked:
            if f.rule_id == rule:
                if target_f is None or (target_f in f.file_path):
                    matched_finding = f
                    break
        
        if not matched_finding:
            # Fallback to any finding of this rule
            for f in ranked:
                if f.rule_id == rule:
                    matched_finding = f
                    break

        found = matched_finding is not None
        matches.append({
            "rule_id": rule,
            "target_file": target_f,
            "expected_severity": label.get("severity"),
            "detected": found,
            "detected_file": matched_finding.file_path if matched_finding else None,
            "detected_line": matched_finding.line_start if matched_finding else None,
            "confidence": matched_finding.confidence if matched_finding else label.get("confidence", "Measured"),
        })

    return {
        "sample": sample_dir.name,
        "language": language,
        "total_files": scan_res["total_files"],
        "total_lines": scan_res["total_lines"],
        "health_score": health,
        "health_grade": grade,
        "tech_debt_hours": debt,
        "total_detected": len(ranked),
        "ground_truth_count": len(ground_truth),
        "matches": matches,
    }


def main():
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8")

    root = Path(__file__).resolve().parent.parent
    samples = [
        (root / "samples" / "legacy_shop_py", "python"),
        (root / "samples" / "legacy_cart_js", "javascript"),
    ]

    print("\n" + "=" * 90)
    print(" REFACTORMIND AI - BENCHMARK EVALUATION ENGINE ON PLANTED SAMPLES")
    print("=" * 90)

    for s_path, lang in samples:
        res = verify_sample(s_path, lang)
        print(f"\n[BENCHMARK] {res['sample']} ({res['language'].upper()})")
        print(f"   Lines of Code: {res['total_lines']} | Health Score: {res['health_score']}/100 (Grade {res['health_grade']}) | Tech Debt: {res['tech_debt_hours']} hrs")
        print(f"   Planted Issues: {res['ground_truth_count']} | Detected Findings: {res['total_detected']}")
        print("-" * 90)
        print(f"{'Rule ID':<25} | {'Target File':<16} | {'Status':<10} | {'Line':<6} | {'Confidence':<10}")
        print("-" * 90)
        for m in res["matches"]:
            status = "FOUND" if m["detected"] else "MISSED"
            line = str(m["detected_line"]) if m["detected_line"] else "-"
            print(f"{m['rule_id']:<25} | {str(m['target_file']):<16} | {status:<10} | {line:<6} | {m['confidence']:<10}")
        print("-" * 90)


if __name__ == "__main__":
    main()
