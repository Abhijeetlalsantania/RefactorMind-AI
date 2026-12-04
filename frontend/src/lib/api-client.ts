/**
 * RefactorMind AI — Typed API Client
 * Connects frontend UI to FastAPI backend engine.
 */

const rawApiUrl = (
  import.meta.env?.BACKEND_URL ||
  import.meta.env?.VITE_API_URL ||
  '/api'
).replace(/\/+$/, '');
const API_BASE_URL =
  rawApiUrl === '/api' || rawApiUrl.endsWith('/api')
    ? rawApiUrl
    : `${rawApiUrl}/api`;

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

export type Severity = 'critical' | 'high' | 'medium' | 'low' | 'info';

export interface Finding {
  id: string;
  run_id: string;
  rule_id: string;
  language: string;
  severity: Severity;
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
  analogy?: string | null;
  modified_code?: string | null;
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

export interface AuditEvent {
  id: string;
  project_id?: string;
  action: string;
  actor: string;
  details_json: Record<string, any>;
  timestamp: string;
}

export interface EngineSettings {
  ai_provider: string;
  beginner_mode: boolean;
  max_lines_method: number;
  max_complexity: number;
  max_nesting_depth: number;
  max_parameters: number;
  max_coupling: number;
  sandbox_timeout_sec: number;
  exclusions: string[];
}

export interface SampleBenchmark {
  id: string;
  sample_key: string;
  title: string;
  language_label: string;
  lines_of_code: number;
  smells_summary: string;
  description: string;
  tags: string[];
  accent_color: string;
  example_snippet: string;
  example_language: string;
}

export interface AntiPatternGuide {
  id: string;
  name: string;
  category: string;
  severity: string;
  confidence: string;
  what_is_it: string;
  beginner_analogy: string;
  why_it_hurts: string;
  when_its_ok: string;
  metric_rule: string;
  before_code: string;
  after_code: string;
}

export interface GlossaryTerm {
  term: string;
  definition: string;
}

export interface PipelineStageDoc {
  id: number;
  title: string;
  subtitle: string;
  icon_name: string;
  tech: string;
  details: string[];
  viva_note: string;
}

export interface VivaQuestion {
  id: string;
  question: string;
  answer: string;
}

export interface ArchitectureSpec {
  stages: PipelineStageDoc[];
  viva_questions: VivaQuestion[];
}

export const apiClient = {
  // Health
  async getHealth(): Promise<{ status: string; app: string; version: string; database?: string }> {
    const res = await fetch(`${API_BASE_URL}/health`);
    if (!res.ok) throw new Error('Backend health check failed');
    return res.json();
  },

  // AI & Engine Status
  async getAiStatus(): Promise<{ gemini_configured: boolean; default_provider: string; active_model: string; provider_display: string }> {
    const res = await fetch(`${API_BASE_URL}/settings/ai-status`);
    if (!res.ok) return { gemini_configured: false, default_provider: 'offline_demo', active_model: 'offline', provider_display: 'Offline Demo Provider' };
    return res.json();
  },

  // Projects
  async getProjects(): Promise<Project[]> {
    const res = await fetch(`${API_BASE_URL}/projects`);
    if (!res.ok) throw new Error('Failed to fetch projects');
    return res.json();
  },

  async getLatestProject(): Promise<Project | null> {
    const res = await fetch(`${API_BASE_URL}/projects/latest`);
    if (!res.ok) return null;
    return res.json();
  },

  async getProject(projectId: string): Promise<Project> {
    const res = await fetch(`${API_BASE_URL}/projects/${projectId}`);
    if (!res.ok) throw new Error('Failed to fetch project details');
    return res.json();
  },

  async createProject(data: { name: string; description?: string; source_type?: string; source_reference?: string }): Promise<Project> {
    const res = await fetch(`${API_BASE_URL}/projects`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.detail || 'Failed to create project');
    }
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
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.detail || 'Failed to create sample snapshot');
    }
    return res.json();
  },

  async createSnapshotFromZip(projectId: string, file: File): Promise<any> {
    const formData = new FormData();
    formData.append('zip_file', file);
    const res = await fetch(`${API_BASE_URL}/projects/${projectId}/snapshots`, {
      method: 'POST',
      body: formData,
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.detail || 'Failed to upload ZIP archive');
    }
    return res.json();
  },

  async createSnapshotFromGithub(projectId: string, githubUrl: string): Promise<any> {
    const formData = new FormData();
    formData.append('github_url', githubUrl);
    const res = await fetch(`${API_BASE_URL}/projects/${projectId}/snapshots`, {
      method: 'POST',
      body: formData,
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.detail || 'Failed to clone repository');
    }
    return res.json();
  },

  // Analysis Runs
  async triggerAnalysis(projectId: string, snapshotId?: string): Promise<AnalysisRun> {
    const url = snapshotId 
      ? `${API_BASE_URL}/projects/${projectId}/analysis-runs?snapshot_id=${snapshotId}`
      : `${API_BASE_URL}/projects/${projectId}/analysis-runs`;
    const res = await fetch(url, { method: 'POST' });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.detail || 'Failed to trigger analysis run');
    }
    return res.json();
  },

  async getLatestRun(): Promise<AnalysisRun | null> {
    const res = await fetch(`${API_BASE_URL}/analysis-runs/latest`);
    if (!res.ok) return null;
    return res.json();
  },

  async getAnalysisRun(runId: string): Promise<AnalysisRun> {
    const res = await fetch(`${API_BASE_URL}/analysis-runs/${runId}`);
    if (!res.ok) throw new Error('Failed to fetch analysis run');
    return res.json();
  },

  async getFindings(runId: string, filters?: { severity?: string; rule_id?: string; status?: string; file_path?: string }): Promise<Finding[]> {
    const params = new URLSearchParams();
    if (filters?.severity && filters.severity !== 'all') params.set('severity', filters.severity);
    if (filters?.rule_id) params.set('rule_id', filters.rule_id);
    if (filters?.status) params.set('status', filters.status);
    if (filters?.file_path) params.set('file_path', filters.file_path);

    const res = await fetch(`${API_BASE_URL}/analysis-runs/${runId}/findings?${params.toString()}`);
    if (!res.ok) throw new Error('Failed to fetch findings');
    return res.json();
  },

  async getLatestFinding(): Promise<Finding | null> {
    const res = await fetch(`${API_BASE_URL}/findings/latest`);
    if (!res.ok) return null;
    return res.json();
  },

  async getFinding(findingId: string): Promise<Finding> {
    const res = await fetch(`${API_BASE_URL}/findings/${findingId}`);
    if (!res.ok) throw new Error('Failed to fetch finding');
    return res.json();
  },

  async getFindingSnippet(findingId: string): Promise<{
    finding_id: string;
    file_path: string;
    language: string;
    line_start: number;
    line_end: number;
    bounded_snippet: string;
    full_content: string;
  }> {
    const res = await fetch(`${API_BASE_URL}/findings/${findingId}/snippet`);
    if (!res.ok) throw new Error('Failed to fetch finding snippet');
    return res.json();
  },

  // Suggestions & Decisions
  async createSuggestion(
    findingId: string,
    options?: { provider?: string; beginner_mode?: boolean }
  ): Promise<Suggestion> {
    const params = new URLSearchParams();
    if (options?.provider) params.set('provider', options.provider);
    if (options?.beginner_mode !== undefined) params.set('beginner_mode', String(options.beginner_mode));

    const url = params.toString()
      ? `${API_BASE_URL}/findings/${findingId}/suggestions?${params.toString()}`
      : `${API_BASE_URL}/findings/${findingId}/suggestions`;

    const res = await fetch(url, { method: 'POST' });
    if (!res.ok) throw new Error('Failed to create suggestion');
    return res.json();
  },

  async regenerateSuggestion(
    suggestionId: string,
    options?: { provider?: string; beginner_mode?: boolean }
  ): Promise<Suggestion> {
    const params = new URLSearchParams();
    if (options?.provider) params.set('provider', options.provider);
    if (options?.beginner_mode !== undefined) params.set('beginner_mode', String(options.beginner_mode));

    const url = params.toString()
      ? `${API_BASE_URL}/suggestions/${suggestionId}/regenerate?${params.toString()}`
      : `${API_BASE_URL}/suggestions/${suggestionId}/regenerate`;

    const res = await fetch(url, { method: 'POST' });
    if (!res.ok) throw new Error('Failed to regenerate suggestion');
    return res.json();
  },

  async getSuggestion(suggestionId: string): Promise<Suggestion> {
    const res = await fetch(`${API_BASE_URL}/suggestions/${suggestionId}`);
    if (!res.ok) throw new Error('Failed to fetch suggestion');
    return res.json();
  },

  async recordDecision(suggestionId: string, decision: 'ACCEPT' | 'REJECT' | 'DEFER', comment?: string): Promise<Suggestion> {
    const res = await fetch(`${API_BASE_URL}/suggestions/${suggestionId}/decision`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ decision, comment }),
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
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.detail || 'Quick scan failed');
    }
    return res.json();
  },

  // History, Comparison & Reports
  async getProjectHistory(projectId: string): Promise<AnalysisRun[]> {
    const res = await fetch(`${API_BASE_URL}/projects/${projectId}/history`);
    if (!res.ok) throw new Error('Failed to fetch project history');
    return res.json();
  },

  async compareRuns(baseRunId: string, targetRunId: string): Promise<{
    base_run: any;
    target_run: any;
    metrics_delta: {
      health_score_delta: number;
      tech_debt_hours_delta: number;
      resolved_count: number;
      new_count: number;
      persisting_count: number;
    };
    resolved_findings: any[];
    new_findings: any[];
  }> {
    const res = await fetch(`${API_BASE_URL}/analysis-runs/compare?base_run_id=${baseRunId}&target_run_id=${targetRunId}`);
    if (!res.ok) throw new Error('Failed to compare runs');
    return res.json();
  },

  getRunReportUrl(runId: string, format: 'json' | 'csv' | 'html'): string {
    return `${API_BASE_URL}/analysis-runs/${runId}/report?format=${format}`;
  },

  async downloadRunReport(runId: string, format: 'csv' | 'html' | 'json'): Promise<void> {
    const url = this.getRunReportUrl(runId, format);
    if (format === 'html') {
      window.open(url, '_blank');
      return;
    }
    const res = await fetch(url);
    if (!res.ok) throw new Error(`Failed to download ${format} report`);
    const blob = await res.blob();
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `refactormind-run-${runId.slice(0, 8)}.${format}`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  },

  async getAuditTrail(): Promise<AuditEvent[]> {
    const res = await fetch(`${API_BASE_URL}/audit`);
    if (!res.ok) throw new Error('Failed to fetch audit trail');
    return res.json();
  },

  // Engine Settings (SQLite)
  async getSettings(): Promise<EngineSettings> {
    const res = await fetch(`${API_BASE_URL}/settings`);
    if (!res.ok) throw new Error('Failed to fetch engine settings');
    return res.json();
  },

  async updateSettings(data: EngineSettings): Promise<EngineSettings> {
    const res = await fetch(`${API_BASE_URL}/settings`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error('Failed to save engine settings');
    return res.json();
  },

  async resetSettings(): Promise<EngineSettings> {
    const res = await fetch(`${API_BASE_URL}/settings/reset`, { method: 'POST' });
    if (!res.ok) throw new Error('Failed to reset engine settings');
    return res.json();
  },

  // SQLite Catalog & Knowledge Base
  async getSamples(): Promise<SampleBenchmark[]> {
    const res = await fetch(`${API_BASE_URL}/samples`);
    if (!res.ok) throw new Error('Failed to fetch sample benchmarks');
    return res.json();
  },

  async getAntiPatterns(): Promise<AntiPatternGuide[]> {
    const res = await fetch(`${API_BASE_URL}/knowledge/anti-patterns`);
    if (!res.ok) throw new Error('Failed to fetch anti-pattern guides');
    return res.json();
  },

  async getGlossaryTerms(): Promise<GlossaryTerm[]> {
    const res = await fetch(`${API_BASE_URL}/knowledge/glossary`);
    if (!res.ok) throw new Error('Failed to fetch glossary terms');
    return res.json();
  },

  async getArchitectureSpec(): Promise<ArchitectureSpec> {
    const res = await fetch(`${API_BASE_URL}/knowledge/architecture`);
    if (!res.ok) throw new Error('Failed to fetch architecture specification');
    return res.json();
  },
};
