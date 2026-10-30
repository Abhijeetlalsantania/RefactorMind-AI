"""
Module dependency and coupling graph analyzer.
Calculates afferent (incoming), efferent (outgoing) coupling,
and circular dependency loops.
"""

from typing import Any
from backend.app.services.parsing.models import ParsedCodeFile


def analyze_repository_coupling(
    parsed_files: list[ParsedCodeFile],
) -> dict[str, Any]:
    """
    Computes module dependency graph, efferent/afferent coupling, and circular dependencies.
    """
    outgoing_map: dict[str, set[str]] = {}
    incoming_map: dict[str, set[str]] = {}
    file_names = {pf.file_path: pf.file_path.split("/")[-1].split(".")[0] for pf in parsed_files}

    for pf in parsed_files:
        outgoing_map[pf.file_path] = set()
        incoming_map[pf.file_path] = set()

    for pf in parsed_files:
        for imp in pf.imports:
            mod = imp.module
            outgoing_map[pf.file_path].add(mod)
            for target_path, stem in file_names.items():
                if mod == stem or mod.endswith(f".{stem}") or mod == target_path:
                    incoming_map[target_path].add(pf.file_path)

    # Detect circular dependencies: A imports B and B imports A
    circular_pairs: dict[str, set[str]] = {pf.file_path: set() for pf in parsed_files}
    for file_a, deps in outgoing_map.items():
        stem_a = file_names.get(file_a, "")
        for file_b, stem_b in file_names.items():
            if file_a == file_b:
                continue
            # If A imports B
            if stem_b in deps or file_b in deps:
                # Check if B imports A
                deps_b = outgoing_map.get(file_b, set())
                if stem_a in deps_b or file_a in deps_b:
                    circular_pairs[file_a].add(file_b)

    results: dict[str, Any] = {}
    for pf in parsed_files:
        efferent = len(outgoing_map[pf.file_path])
        afferent = len(incoming_map[pf.file_path])
        circ = sorted(list(circular_pairs[pf.file_path]))
        results[pf.file_path] = {
            "efferent_coupling": efferent,
            "afferent_coupling": afferent,
            "outgoing_modules": sorted(list(outgoing_map[pf.file_path])),
            "incoming_files": sorted(list(incoming_map[pf.file_path])),
            "circular_dependencies": circ,
            "has_circular": len(circ) > 0,
            "instability": (efferent / (efferent + afferent)) if (efferent + afferent) > 0 else 0.0,
        }

    return results
