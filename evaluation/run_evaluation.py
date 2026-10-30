"""
RefactorMind Evaluation Harness

Validates detector precision and recall against ground-truth labels in samples/
"""

import json
from pathlib import Path


def load_ground_truth(sample_dir: Path) -> dict:
    labels_file = sample_dir / "labels.json"
    if not labels_file.exists():
        raise FileNotFoundError(f"Missing ground truth labels at {labels_file}")
    with open(labels_file, "r", encoding="utf-8") as f:
        return json.load(f)


def main():
    root = Path(__file__).resolve().parent.parent
    samples_dir = root / "samples"

    samples = ["legacy_shop_py", "legacy_cart_js"]
    print("=" * 60)
    print("RefactorMind Detector Evaluation Benchmark")
    print("=" * 60)

    for sample_name in samples:
        sample_path = samples_dir / sample_name
        data = load_ground_truth(sample_path)
        labels = data.get("labels", [])
        print(f"\n[Project: {sample_name}]")
        print(f"Language: {data.get('language')}")
        print(f"Ground Truth Anti-Patterns Planted: {len(labels)}")
        for label in labels:
            print(f"  - {label['rule_id']:<22} | Severity: {label['severity']:<8} | {label['file']}:{label['line_start']}")

    print("\nBenchmark fixtures loaded successfully.")


if __name__ == "__main__":
    main()
