"""
Unit tests with positive and negative fixtures for all 12 detectors.
"""

import pytest
from backend.app.services.parsing.python_parser import parse_python_source
from backend.app.services.parsing.js_parser import parse_javascript_source
from backend.app.services.metrics.duplication import find_code_duplicates
from backend.app.services.metrics.coupling import analyze_repository_coupling
from backend.app.services.detectors.implementations import (
    LongMethodDetector,
    DeepNestingDetector,
    DuplicateCodeDetector,
    GodClassDetector,
    ComplexConditionalDetector,
    MagicNumberDetector,
    ExcessiveCouplingDetector,
    DeadCodeDetector,
    LongParameterListDetector,
    BroadExceptDetector,
    GlobalStateDetector,
    HardcodedSecretDetector,
)


# 1. LONG_METHOD
def test_long_method_detector():
    pos_code = "def large_fn():\n" + "\n".join([f"    x = {i}" for i in range(60)])
    neg_code = "def clean_fn():\n    return 42\n"

    parsed_pos = parse_python_source(pos_code, "pos.py")
    parsed_neg = parse_python_source(neg_code, "neg.py")

    det = LongMethodDetector()
    findings_pos = det.detect({"parsed_files": [parsed_pos]})
    findings_neg = det.detect({"parsed_files": [parsed_neg]})

    assert len(findings_pos) >= 1
    assert findings_pos[0].rule_id == "LONG_METHOD"
    assert len(findings_neg) == 0


# 2. DEEP_NESTING
def test_deep_nesting_detector():
    pos_code = """
def nested_func(a, b, c, d):
    if a:
        for x in b:
            while c:
                if d:
                    print("too deep")
"""
    neg_code = """
def flat_func(a, b):
    if not a:
        return
    for x in b:
        print(x)
"""
    parsed_pos = parse_python_source(pos_code, "pos.py")
    parsed_neg = parse_python_source(neg_code, "neg.py")

    det = DeepNestingDetector()
    assert len(det.detect({"parsed_files": [parsed_pos]})) >= 1
    assert len(det.detect({"parsed_files": [parsed_neg]})) == 0


# 3. DUPLICATE_CODE
def test_duplicate_code_detector():
    block = "\n".join([f"    step_{i} = calculate_value({i})" for i in range(8)])
    file1 = f"def process_a():\n{block}\n"
    file2 = f"def process_b():\n{block}\n"
    file3 = "def unique():\n    return 'distinct'\n"

    dups = find_code_duplicates([
        {"path": "f1.py", "content": file1},
        {"path": "f2.py", "content": file2},
        {"path": "f3.py", "content": file3},
    ])
    det = DuplicateCodeDetector()
    findings = det.detect({"duplicates": dups})

    assert len(findings) >= 1
    assert findings[0].rule_id == "DUPLICATE_CODE"


# 4. GOD_CLASS
def test_god_class_detector():
    methods = "\n".join([f"    def action_{i}(self):\n        pass" for i in range(18)])
    pos_code = f"class MonolithManager:\n{methods}\n"
    neg_code = "class CohesiveWorker:\n    def execute(self):\n        pass\n"

    parsed_pos = parse_python_source(pos_code, "pos.py")
    parsed_neg = parse_python_source(neg_code, "neg.py")

    det = GodClassDetector()
    assert len(det.detect({"parsed_files": [parsed_pos]})) >= 1
    assert len(det.detect({"parsed_files": [parsed_neg]})) == 0


# 5. COMPLEX_CONDITIONAL
def test_complex_conditional_detector():
    pos_code = "if a and b and c and d:\n    execute()\n"
    neg_code = "if is_valid:\n    execute()\n"

    parsed_pos = parse_python_source(pos_code, "pos.py")
    parsed_neg = parse_python_source(neg_code, "neg.py")

    det = ComplexConditionalDetector()
    assert len(det.detect({"parsed_files": [parsed_pos]})) >= 1
    assert len(det.detect({"parsed_files": [parsed_neg]})) == 0


# 6. MAGIC_NUMBER
def test_magic_number_detector():
    pos_code = "total = price * 86400 * 0.175\n"
    neg_code = "total = price * 1 + 0\n"

    parsed_pos = parse_python_source(pos_code, "pos.py")
    parsed_neg = parse_python_source(neg_code, "neg.py")

    det = MagicNumberDetector()
    assert len(det.detect({"parsed_files": [parsed_pos]})) >= 1
    assert len(det.detect({"parsed_files": [parsed_neg]})) == 0


# 7. EXCESSIVE_COUPLING
def test_excessive_coupling_detector():
    pos_imports = "\n".join([f"import mod_{i}" for i in range(15)])
    parsed_pos = parse_python_source(pos_imports, "pos.py")
    parsed_neg = parse_python_source("import os\nimport sys", "neg.py")

    coupling = analyze_repository_coupling([parsed_pos, parsed_neg])
    det = ExcessiveCouplingDetector()

    findings = det.detect({"coupling": coupling})
    assert len(findings) == 1
    assert findings[0].file_path == "pos.py"


# 8. DEAD_CODE
def test_dead_code_detector():
    pos_code = """
def calc(x):
    return x * 2
    print("this will never run")
    x = 10
"""
    neg_code = """
def calc(x):
    print("running")
    return x * 2
"""
    parsed_pos = parse_python_source(pos_code, "pos.py")
    parsed_neg = parse_python_source(neg_code, "neg.py")

    det = DeadCodeDetector()
    assert len(det.detect({"parsed_files": [parsed_pos]})) >= 1
    assert len(det.detect({"parsed_files": [parsed_neg]})) == 0


# 9. LONG_PARAMETER_LIST
def test_long_parameter_list_detector():
    pos_code = "def create_invoice(user, items, tax, discount, shipping, currency, notes):\n    pass\n"
    neg_code = "def create_invoice(invoice_options):\n    pass\n"

    parsed_pos = parse_python_source(pos_code, "pos.py")
    parsed_neg = parse_python_source(neg_code, "neg.py")

    det = LongParameterListDetector()
    assert len(det.detect({"parsed_files": [parsed_pos]})) >= 1
    assert len(det.detect({"parsed_files": [parsed_neg]})) == 0


# 10. BROAD_EXCEPT
def test_broad_except_detector():
    pos_code = """
try:
    process()
except:
    pass
"""
    neg_code = """
try:
    process()
except ValueError as err:
    logger.error("Invalid value: %s", err)
"""
    parsed_pos = parse_python_source(pos_code, "pos.py")
    parsed_neg = parse_python_source(neg_code, "neg.py")

    det = BroadExceptDetector()
    assert len(det.detect({"parsed_files": [parsed_pos]})) >= 1
    assert len(det.detect({"parsed_files": [parsed_neg]})) == 0


# 11. GLOBAL_STATE
def test_global_state_detector():
    pos_code = """
counter = 0
def increment():
    global counter
    counter += 1
"""
    neg_code = """
class Counter:
    def __init__(self):
        self.count = 0
    def inc(self):
        self.count += 1
"""
    parsed_pos = parse_python_source(pos_code, "pos.py")
    parsed_neg = parse_python_source(neg_code, "neg.py")

    det = GlobalStateDetector()
    assert len(det.detect({"parsed_files": [parsed_pos]})) >= 1
    assert len(det.detect({"parsed_files": [parsed_neg]})) == 0


# 12. HARDCODED_SECRET
def test_hardcoded_secret_detector():
    pos_code = 'api_key = "sk_live_9876543210abcdef12345"\n'
    neg_code = 'api_key = os.getenv("API_KEY")\n'

    parsed_pos = parse_python_source(pos_code, "pos.py")
    parsed_neg = parse_python_source(neg_code, "neg.py")

    det = HardcodedSecretDetector()
    findings_pos = det.detect({"parsed_files": [parsed_pos]})
    findings_neg = det.detect({"parsed_files": [parsed_neg]})

    assert len(findings_pos) >= 1
    assert findings_pos[0].rule_id == "HARDCODED_SECRET"
    # Ensure secret is masked in evidence
    assert "sk_live_9876543210abcdef12345" not in findings_pos[0].evidence_json["masked_value"]
    assert "***" in findings_pos[0].evidence_json["masked_value"]
    assert len(findings_neg) == 0

