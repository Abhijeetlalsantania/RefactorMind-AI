"""
Report exporters generating JSON, CSV, and printable HTML summaries.
"""

import csv
import io
import json
from datetime import datetime, timezone
from typing import Any


def export_json_report(run_data: dict[str, Any]) -> str:
    """Produces structured JSON analysis report."""
    return json.dumps(run_data, indent=2, default=str)


def export_csv_report(findings: list[dict[str, Any]]) -> str:
    """Produces CSV of findings with rule, severity, location, and evidence."""
    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow([
        "Rule ID",
        "Severity",
        "Confidence",
        "File Path",
        "Line Start",
        "Line End",
        "Affected Symbol",
        "Description",
        "Priority Score",
        "Remediation Advice",
    ])
    for f in findings:
        writer.writerow([
            f.get("rule_id", ""),
            f.get("severity", ""),
            f.get("confidence", ""),
            f.get("file_path", ""),
            f.get("line_start", ""),
            f.get("line_end", ""),
            f.get("affected_symbol", ""),
            f.get("description", ""),
            f.get("priority_score", ""),
            f.get("remediation_advice", ""),
        ])
    return output.getvalue()


def export_html_report(run_data: dict[str, Any]) -> str:
    """Produces an executive HTML report styled with print-to-PDF optimizations."""
    findings = run_data.get("findings", [])
    project = run_data.get("project", {})
    health = run_data.get("health_score", 100)
    grade = run_data.get("health_grade", "A")
    debt = run_data.get("tech_debt_hours", 0)

    rows_html = "".join([
        f"""<tr>
            <td><span class="badge {f.get('severity', 'info')}">{f.get('severity', '').upper()}</span></td>
            <td><strong>{f.get('rule_id', '')}</strong></td>
            <td><code>{f.get('file_path', '')}:{f.get('line_start', '')}</code></td>
            <td>{f.get('description', '')}</td>
            <td>{f.get('confidence', '')}</td>
        </tr>"""
        for f in findings
    ])

    return f"""<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <title>RefactorMind AI — Code Health Audit Report</title>
    <style>
        body {{
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
            color: #111827;
            margin: 40px;
            line-height: 1.5;
        }}
        .header {{ border-bottom: 2px solid #E5E7EB; padding-bottom: 20px; margin-bottom: 30px; }}
        .header h1 {{ margin: 0 0 8px 0; color: #4F46E5; }}
        .metrics-grid {{ display: flex; gap: 20px; margin-bottom: 30px; }}
        .metric-card {{
            border: 1px solid #E5E7EB; border-radius: 8px; padding: 16px 24px; min-width: 140px;
            background: #F9FAFB;
        }}
        .metric-value {{ font-size: 28px; font-weight: bold; color: #111827; }}
        .metric-label {{ font-size: 13px; color: #6B7280; text-transform: uppercase; }}
        table {{ width: 100%; border-collapse: collapse; margin-top: 20px; }}
        th, td {{ border: 1px solid #E5E7EB; padding: 10px 12px; text-align: left; font-size: 13px; }}
        th {{ background: #F3F4F6; }}
        .badge {{ padding: 3px 8px; border-radius: 4px; font-size: 11px; font-weight: bold; color: white; }}
        .badge.critical {{ background: #EF4444; }}
        .badge.high {{ background: #F97316; }}
        .badge.medium {{ background: #F59E0B; }}
        .badge.low {{ background: #0EA5E9; }}
        .badge.info {{ background: #64748B; }}
        @media print {{
            body {{ margin: 20mm; }}
            .no-print {{ display: none; }}
        }}
    </style>
</head>
<body>
    <div class="header">
        <h1>RefactorMind AI — Code Health & Refactoring Audit</h1>
        <div>Project: <strong>{project.get('name', 'Codebase Scan')}</strong> | Generated: {datetime.now(timezone.utc).strftime('%Y-%m-%d %H:%M UTC')}</div>
    </div>

    <div class="metrics-grid">
        <div class="metric-card">
            <div class="metric-value">{health} / 100</div>
            <div class="metric-label">Health Score (Grade {grade})</div>
        </div>
        <div class="metric-card">
            <div class="metric-value">{len(findings)}</div>
            <div class="metric-label">Total Findings</div>
        </div>
        <div class="metric-card">
            <div class="metric-value">{debt} hrs</div>
            <div class="metric-label">Estimated Tech Debt</div>
        </div>
    </div>

    <h2>Detected Code Smells & Architectural Anti-Patterns</h2>
    <table>
        <thead>
            <tr>
                <th>Severity</th>
                <th>Rule</th>
                <th>Location</th>
                <th>Description</th>
                <th>Confidence</th>
            </tr>
        </thead>
        <tbody>
            {rows_html if rows_html else '<tr><td colspan="5">No issues detected. Codebase meets quality thresholds!</td></tr>'}
        </tbody>
    </table>
</body>
</html>
"""

