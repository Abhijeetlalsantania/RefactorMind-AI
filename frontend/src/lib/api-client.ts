/**
 * RefactorMind AI — Typed API Client
 * Facilitates communication with the FastAPI backend engine.
 */

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000/api';

export interface Project {
  id: string;
  name: string;
  description?: string;
  source_type: string;
  source_reference?: string;
  created_at: string;
}

export interface AnalysisRun {
  id: string;
  project_id: string;
  snapshot_id: string;
  status: 'PENDING' | 'RUNNING' | 'COMPLETED' | 'FAILED';
  progress_pct: number;
  progress_message: string;
  health_score: number;
  health_grade: string;
  tech_debt_hours: number;
  summary: Record<string, any>;
  created_at: string;
  completed_at?: string;
}

export interface Finding {
  id: string;
  run_id: string;
  rule_id: string;
  language: string;
  severity: 'critical' | 'high' | 'medium' | 'low' | 'info';
  confidence: 'Measured' | 'Heuristic';
  file_path: string;
  line_start: number;
  line_end: number;
  affected_symbol?: string;
  description: string;
  evidence_json: Record<string, any>;
  priority_score: number;
  remediation_advice?: string;
  status: 'OPEN' | 'ACCEPTED' | 'REJECTED' | 'DEFERRED';
}

export interface Suggestion {
  id: string;
  finding_id: string;
  provider: string;
  title: string;
  rationale: string;
  risks: string;
  unified_diff?: string;
  status: 'UNVERIFIED' | 'ACCEPTED' | 'REJECTED' | 'DEFERRED';
  created_at: string;
}

export interface ValidationResult {
  id: string;
  suggestion_id: string;
  syntax_check: 'passed' | 'failed' | 'skipped';
  test_check: 'passed' | 'limited' | 'failed' | 'skipped';
  linter_check: 'passed' | 'failed' | 'skipped';
  outcome: 'passed' | 'limited' | 'failed' | 'error';
  details: Record<string, any>;
  created_at: string;
}

export interface QuickScanResponse {
  language: string;
  total_lines: number;
  health_score: number;
  health_grade: string;
  findings: Finding[];
  quick_wins: Finding[];
}

export const apiClient = {
  // Health
  async getHealth(): Promise<{ status: string; app: string; version: string }> {
    const res = await fetch(`${API_BASE_URL}/health`);
    if (!res.ok) throw new Error('Backend health check failed');
    return res.json();
  },

  // Projects
  async getProjects(): Promise<Project[]> {
    const res = await fetch(`${API_BASE_URL}/projects`);
    if (!res.ok) throw new Error('Failed to fetch projects');
    return res.json();
  },

  async createProject(data: { name: string; description?: string; source_type?: string }): Promise<Project> {
    const res = await fetch(`${API_BASE_URL}/projects`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error('Failed to create project');
    return res.json();
  },

  // Snapshots
  async createSnapshotFromSample(projectId: string, sampleName: string): Promise<any> {
    const formData = new FormData();
    formData.append('sample_name', sampleName);
    const res = await fetch(`${API_BASE_URL}/projects/${projectId}/snapshots`, {
      method: 'POST',
      body: formData,
    });
    if (!res.ok) throw new Error('Failed to create sample snapshot');
    return res.json();
  },

  async createSnapshotFromZip(projectId: string, file: File): Promise<any> {
    const formData = new FormData();
    formData.append('zip_file', file);
    const res = await fetch(`${API_BASE_URL}/projects/${projectId}/snapshots`, {
      method: 'POST',
      body: formData,
    });
    if (!res.ok) throw new Error('Failed to upload ZIP archive');
    return res.json();
  },

  // Analysis Runs
  async triggerAnalysis(projectId: string, snapshotId?: string): Promise<AnalysisRun> {
    const url = snapshotId 
      ? `${API_BASE_URL}/projects/${projectId}/analysis-runs?snapshot_id=${snapshotId}`
      : `${API_BASE_URL}/projects/${projectId}/analysis-runs`;
    const res = await fetch(url, { method: 'POST' });
    if (!res.ok) throw new Error('Failed to trigger analysis run');
    return res.json();
  },

  async getAnalysisRun(runId: string): Promise<AnalysisRun> {
    const res = await fetch(`${API_BASE_URL}/analysis-runs/${runId}`);
    if (!res.ok) throw new Error('Failed to fetch analysis run');
    return res.json();
  },

  async getFindings(runId: string, filters?: { severity?: string; rule_id?: string; status?: string }): Promise<Finding[]> {
    const params = new URLSearchParams();
    if (filters?.severity) params.set('severity', filters.severity);
    if (filters?.rule_id) params.set('rule_id', filters.rule_id);
    if (filters?.status) params.set('status', filters.status);

    const res = await fetch(`${API_BASE_URL}/analysis-runs/${runId}/findings?${params.toString()}`);
    if (!res.ok) throw new Error('Failed to fetch findings');
    return res.json();
  },

  // Suggestions & Decisions
  async createSuggestion(findingId: string): Promise<Suggestion> {
    const res = await fetch(`${API_BASE_URL}/findings/${findingId}/suggestions`, { method: 'POST' });
    if (!res.ok) throw new Error('Failed to create suggestion');
    return res.json();
  },

  async recordDecision(suggestionId: string, decision: 'ACCEPT' | 'REJECT' | 'DEFER'): Promise<Suggestion> {
    const res = await fetch(`${API_BASE_URL}/suggestions/${suggestionId}/decision`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ decision }),
    });
    if (!res.ok) throw new Error('Failed to record decision');
    return res.json();
  },

  async undoDecision(suggestionId: string): Promise<Suggestion> {
    const res = await fetch(`${API_BASE_URL}/suggestions/${suggestionId}/undo`, { method: 'POST' });
    if (!res.ok) throw new Error('Failed to undo decision');
    return res.json();
  },

  async runValidation(suggestionId: string): Promise<ValidationResult> {
    const res = await fetch(`${API_BASE_URL}/suggestions/${suggestionId}/validations`, { method: 'POST' });
    if (!res.ok) throw new Error('Failed to validate suggestion');
    return res.json();
  },

  // Quick Scan
  async quickScan(code: string, language: string = 'python'): Promise<QuickScanResponse> {
    const res = await fetch(`${API_BASE_URL}/quick-scan`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code, language }),
    });
    if (!res.ok) throw new Error('Quick scan failed');
    return res.json();
  },
};
