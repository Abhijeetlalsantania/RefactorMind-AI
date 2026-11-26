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
    run_id = run_data.get("run_id", "latest")
    completed_at = run_data.get("completed_at", datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M UTC"))

    critical_count = sum(1 for f in findings if f.get("severity") == "critical")
    high_count = sum(1 for f in findings if f.get("severity") == "high")
    medium_count = sum(1 for f in findings if f.get("severity") == "medium")
    low_count = sum(1 for f in findings if f.get("severity") == "low")

    rows_html = "".join([
        f"""<tr>
            <td><span class="badge {f.get('severity', 'info')}">{f.get('severity', '').upper()}</span></td>
            <td><strong>{f.get('rule_id', '')}</strong></td>
            <td><code>{f.get('file_path', '')}:{f.get('line_start', '')}</code></td>
            <td>{f.get('description', '')}</td>
            <td><span class="conf-badge {f.get('confidence', 'Heuristic').lower()}">{f.get('confidence', 'Heuristic')}</span></td>
            <td>{f.get('remediation_advice', 'Refactor method to comply with clean architecture.')}</td>
        </tr>"""
        for f in findings
    ])

    return f"""<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <title>RefactorMind AI — Code Health Audit Report ({project.get('name', 'Codebase')})</title>
    <style>
        @page {{
            size: A4 landscape;
            margin: 15mm;
        }}
        * {{
            box-sizing: border-box;
        }}
        body {{
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
            color: #0F172A;
            background: #FFFFFF;
            margin: 0;
            padding: 30px;
            line-height: 1.5;
        }}
        .no-print-bar {{
            background: #F1F5F9;
            border: 1px solid #CBD5E1;
            padding: 12px 20px;
            border-radius: 8px;
            margin-bottom: 24px;
            display: flex;
            justify-content: space-between;
            align-items: center;
        }}
        .print-btn {{
            background: #4F46E5;
            color: #FFFFFF;
            border: none;
            padding: 8px 18px;
            border-radius: 6px;
            font-weight: 600;
            font-size: 13px;
            cursor: pointer;
        }}
        .header {{
            border-bottom: 2px solid #E2E8F0;
            padding-bottom: 16px;
            margin-bottom: 24px;
            display: flex;
            justify-content: space-between;
            align-items: flex-start;
        }}
        .header h1 {{
            margin: 0 0 6px 0;
            color: #4F46E5;
            font-size: 24px;
            letter-spacing: -0.5px;
        }}
        .header .meta {{
            font-size: 13px;
            color: #64748B;
        }}
        .header .academic-badge {{
            background: #EEF2FF;
            color: #4338CA;
            border: 1px solid #C7D2FE;
            padding: 6px 12px;
            border-radius: 6px;
            font-size: 11px;
            font-weight: 600;
            text-align: right;
        }}
        .metrics-grid {{
            display: grid;
            grid-template-columns: repeat(4, 1fr);
            gap: 16px;
            margin-bottom: 24px;
        }}
        .metric-card {{
            border: 1px solid #E2E8F0;
            border-radius: 8px;
            padding: 16px;
            background: #F8FAFC;
        }}
        .metric-value {{
            font-size: 26px;
            font-weight: 800;
            color: #0F172A;
            line-height: 1.2;
        }}
        .metric-label {{
            font-size: 11px;
            color: #64748B;
            text-transform: uppercase;
            font-weight: 600;
            margin-top: 4px;
        }}
        .severity-pills {{
            display: flex;
            gap: 10px;
            margin-bottom: 20px;
        }}
        .pill {{
            padding: 4px 10px;
            border-radius: 20px;
            font-size: 12px;
            font-weight: 600;
            display: flex;
            align-items: center;
            gap: 6px;
        }}
        .pill-critical {{ background: #FFE4E6; color: #BE123C; }}
        .pill-high {{ background: #FFEDD5; color: #C2410C; }}
        .pill-medium {{ background: #FEF9C3; color: #A16207; }}
        .pill-low {{ background: #E0F2FE; color: #0369A1; }}
        table {{
            width: 100%;
            border-collapse: collapse;
            margin-top: 10px;
            page-break-inside: auto;
        }}
        tr {{
            page-break-inside: avoid;
            page-break-after: auto;
        }}
        th, td {{
            border: 1px solid #E2E8F0;
            padding: 8px 10px;
            text-align: left;
            font-size: 12px;
        }}
        th {{
            background: #F1F5F9;
            font-weight: 700;
            color: #475569;
            text-transform: uppercase;
            font-size: 11px;
            letter-spacing: 0.5px;
        }}
        code {{
            font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
            background: #F1F5F9;
            padding: 2px 4px;
            border-radius: 4px;
            font-size: 11px;
            color: #334155;
        }}
        .badge {{
            padding: 2px 6px;
            border-radius: 4px;
            font-size: 10px;
            font-weight: 700;
            color: white;
            display: inline-block;
        }}
        .badge.critical {{ background: #E11D48; }}
        .badge.high {{ background: #EA580C; }}
        .badge.medium {{ background: #D97706; }}
        .badge.low {{ background: #0284C7; }}
        .badge.info {{ background: #64748B; }}
        .conf-badge {{
            padding: 2px 6px;
            border-radius: 4px;
            font-size: 10px;
            font-weight: 600;
        }}
        .conf-badge.measured {{
            background: #DCFCE7;
            color: #15803D;
            border: 1px solid #86EFAC;
        }}
        .conf-badge.heuristic {{
            background: #FEF3C7;
            color: #B45309;
            border: 1px solid #FCD34D;
        }}
        .footer {{
            margin-top: 30px;
            padding-top: 15px;
            border-top: 1px solid #E2E8F0;
            font-size: 11px;
            color: #94A3B8;
            display: flex;
            justify-content: space-between;
        }}
        @media print {{
            body {{
                padding: 0;
            }}
            .no-print, .no-print-bar {{
                display: none !important;
            }}
        }}
    </style>
</head>
<body>
    <div class="no-print-bar">
        <div>
            <strong>Print to PDF View:</strong> Use landscape orientation and enable background graphics for best results.
        </div>
        <button class="print-btn" onclick="window.print()">Print / Save as PDF</button>
    </div>

    <div class="header">
        <div>
            <h1>RefactorMind AI — Code Health & Refactoring Audit</h1>
            <div class="meta">
                Project: <strong>{project.get('name', 'Codebase Scan')}</strong> |
                Run ID: <code>{run_id[:12]}</code> |
                Generated: {completed_at}
            </div>
        </div>
        <div class="academic-badge">
            RefactorMind AI • Evaluation Suite<br>
            Abhijeet Lalsantania (2415500011) • Group 194
        </div>
    </div>

    <div class="metrics-grid">
        <div class="metric-card">
            <div class="metric-value">{health} / 100</div>
            <div class="metric-label">Code Health Score (Grade {grade})</div>
        </div>
        <div class="metric-card">
            <div class="metric-value">{len(findings)}</div>
            <div class="metric-label">Total Code Smells</div>
        </div>
        <div class="metric-card">
            <div class="metric-value">{debt} hrs</div>
            <div class="metric-label">Remediation Tech Debt</div>
        </div>
        <div class="metric-card">
            <div class="metric-value">{critical_count + high_count}</div>
            <div class="metric-label">High / Critical Priority</div>
        </div>
    </div>

    <div class="severity-pills">
        <span class="pill pill-critical">Critical: {critical_count}</span>
        <span class="pill pill-high">High: {high_count}</span>
        <span class="pill pill-medium">Medium: {medium_count}</span>
        <span class="pill pill-low">Low: {low_count}</span>
    </div>

    <h3 style="margin-top: 20px; font-size: 16px;">Detailed Code Smells & Architectural Anti-Patterns</h3>
    <table>
        <thead>
            <tr>
                <th style="width: 75px;">Severity</th>
                <th style="width: 140px;">Rule ID</th>
                <th style="width: 160px;">Location</th>
                <th>Description</th>
                <th style="width: 90px;">Confidence</th>
                <th>Remediation Advice</th>
            </tr>
        </thead>
        <tbody>
            {rows_html if rows_html else '<tr><td colspan="6" style="text-align: center; padding: 20px; color: #16A34A;">No anti-patterns detected. Codebase satisfies all quality thresholds!</td></tr>'}
        </tbody>
    </table>

    <div class="footer">
        <span>RefactorMind AI — Review-First Legacy Code Modernization Engine</span>
        <span>Confidential & Academic Evaluation Record</span>
    </div>
</body>
</html>
"""

