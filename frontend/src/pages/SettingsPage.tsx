import { useState, useEffect } from "react"
import {
  Settings,
  Shield,
  Cpu,
  Key,
  Sliders,
  Check,
  FolderMinus,
  RotateCcw,
  Sparkles,
  Info,
  Clock,
  Lock,
  ExternalLink,
  Loader2
} from "lucide-react"
import { Card } from "@/components/ui/Card"
import { Button } from "@/components/ui/Button"
import { Badge } from "@/components/ui/Badge"
import { apiClient } from "@/lib/api-client"

interface AppSettings {
  aiProvider: "offline" | "gemini"
  geminiApiKey: string
  beginnerMode: boolean
  maxLinesMethod: number
  maxComplexity: number
  maxNestingDepth: number
  maxParameters: number
  maxCoupling: number
  sandboxTimeoutSec: number
  exclusions: string[]
}

const DEFAULT_SETTINGS: AppSettings = {
  aiProvider: "offline",
  geminiApiKey: "",
  beginnerMode: true,
  maxLinesMethod: 50,
  maxComplexity: 10,
  maxNestingDepth: 4,
  maxParameters: 5,
  maxCoupling: 8,
  sandboxTimeoutSec: 10,
  exclusions: [
    "node_modules/**",
    ".git/**",
    "venv/**",
    ".venv/**",
    "dist/**",
    "build/**",
    "__pycache__/**",
    "*.min.js",
  ],
}

export function SettingsPage() {
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS)
  const [newExclusion, setNewExclusion] = useState("")
  const [savedNotice, setSavedNotice] = useState(false)
  const [aiStatus, setAiStatus] = useState<{
    gemini_configured: boolean
    default_provider: string
    active_model: string
    provider_display: string
  } | null>(null)
  const [isTestingKey, setIsTestingKey] = useState(false)
  const [testResult, setTestResult] = useState<string | null>(null)

  // Load from localStorage on mount and query AI status
  useEffect(() => {
    try {
      const stored = localStorage.getItem("refactormind_settings")
      if (stored) {
        setSettings(JSON.parse(stored))
      }
    } catch {
      // ignore
    }

    apiClient.getAiStatus().then((status) => {
      setAiStatus(status)
      if (status.gemini_configured) {
        setSettings((prev) => ({ ...prev, aiProvider: "gemini" }))
      }
    }).catch(() => null)
  }, [])

  const handleTestGemini = async () => {
    setIsTestingKey(true)
    setTestResult(null)
    try {
      const [health, status] = await Promise.all([
        apiClient.getHealth(),
        apiClient.getAiStatus(),
      ])
      setAiStatus(status)
      if (status.gemini_configured) {
        setTestResult(`Success: Backend (${health.version}) & Google Gemini (${status.active_model}) are operational.`)
      } else {
        setTestResult(`Backend (${health.version}) online, but GEMINI_API_KEY is not configured in .env.`)
      }
    } catch (err: any) {
      setTestResult(`Connection error: ${err.message}`)
    } finally {
      setIsTestingKey(false)
    }
  }

  const handleSave = () => {
    localStorage.setItem("refactormind_settings", JSON.stringify(settings))
    setSavedNotice(true)
    setTimeout(() => setSavedNotice(false), 2500)
  }

  const handleReset = () => {
    setSettings(DEFAULT_SETTINGS)
    localStorage.setItem("refactormind_settings", JSON.stringify(DEFAULT_SETTINGS))
    setSavedNotice(true)
    setTimeout(() => setSavedNotice(false), 2500)
  }

  const addExclusion = () => {
    if (!newExclusion.trim()) return
    if (!settings.exclusions.includes(newExclusion.trim())) {
      setSettings((prev) => ({
        ...prev,
        exclusions: [...prev.exclusions, newExclusion.trim()],
      }))
    }
    setNewExclusion("")
  }

  const removeExclusion = (pattern: string) => {
    setSettings((prev) => ({
      ...prev,
      exclusions: prev.exclusions.filter((p) => p !== pattern),
    }))
  }

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[var(--text-primary)] flex items-center gap-2">
            <Settings className="h-6 w-6 text-[var(--brand-indigo)]" />
            Engine Settings & Configuration
          </h1>
          <p className="text-sm text-[var(--text-muted)] mt-1">
            Configure AST detection thresholds, AI refactoring providers, privacy safeguards, and file exclusions.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={handleReset} className="gap-1.5 text-xs">
            <RotateCcw className="h-3.5 w-3.5" /> Reset Defaults
          </Button>
          <Button variant="default" size="sm" onClick={handleSave} className="gap-1.5">
            {savedNotice ? <Check className="h-4 w-4" /> : <Settings className="h-4 w-4" />}
            {savedNotice ? "Configuration Saved!" : "Save Configuration"}
          </Button>
        </div>
      </div>

      {savedNotice && (
        <div className="p-3 rounded-app-sm bg-[var(--semantic-success-bg)] border border-[var(--semantic-success-border)] text-xs text-[var(--semantic-success)] font-semibold flex items-center gap-2 animate-in fade-in-50">
          <Check className="h-4 w-4 shrink-0" />
          Settings persisted to workspace configuration. Changes will apply to upcoming scans and diff reviews.
        </div>
      )}

      {/* AI Provider Configuration */}
      <Card glass className="p-6 space-y-4">
        <div className="flex items-center justify-between border-b border-token pb-3">
          <div className="flex items-center gap-2">
            <div className="h-8 w-8 rounded-full bg-[var(--brand-glow)] text-[var(--brand-teal)] flex items-center justify-center">
              <Cpu className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-base font-bold text-[var(--text-primary)]">
                AI Refactoring Intelligence Provider
              </h3>
              <p className="text-xs text-[var(--text-muted)]">
                Switch between zero-network Offline Demo Provider and cloud Google Gemini API.
              </p>
            </div>
          </div>
          <Badge variant="outline" className="font-mono text-[10px]">
            {settings.aiProvider === "offline" ? "Zero Network" : "Cloud LLM"}
          </Badge>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div
            onClick={() => setSettings((s) => ({ ...s, aiProvider: "offline" }))}
            className={`p-4 rounded-app-sm border cursor-pointer transition-all ${
              settings.aiProvider === "offline"
                ? "bg-[var(--brand-glow)] border-[var(--brand-indigo)] shadow-soft"
                : "bg-[var(--bg-elevated)] border-token hover:border-[var(--brand-indigo)]/50"
            }`}
          >
            <div className="flex items-center justify-between mb-1">
              <span className="font-bold text-sm text-[var(--text-primary)] flex items-center gap-1.5">
                Offline Demo Provider
              </span>
              <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded bg-[var(--semantic-success-bg)] text-[var(--semantic-success)] font-semibold">
                Default
              </span>
            </div>
            <p className="text-xs text-[var(--text-muted)] mt-1">
              Deterministic AST-grounded patches, real-world analogies, and instant unified diffs without an API key.
            </p>
          </div>

          <div
            onClick={() => setSettings((s) => ({ ...s, aiProvider: "gemini" }))}
            className={`p-4 rounded-app-sm border cursor-pointer transition-all ${
              settings.aiProvider === "gemini"
                ? "bg-[var(--brand-glow)] border-[var(--brand-indigo)] shadow-soft"
                : "bg-[var(--bg-elevated)] border-token hover:border-[var(--brand-indigo)]/50"
            }`}
          >
            <div className="flex items-center justify-between mb-1">
              <span className="font-bold text-sm text-[var(--text-primary)] flex items-center gap-1.5">
                <Sparkles className="h-4 w-4 text-emerald-400" />
                Google Gemini API
              </span>
              <span className={`text-[10px] font-mono uppercase px-2 py-0.5 rounded font-semibold ${
                aiStatus?.gemini_configured
                  ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/30"
                  : "bg-[var(--brand-glow)] text-[var(--brand-indigo)]"
              }`}>
                {aiStatus?.gemini_configured ? "Active (.env)" : "Gemini 3.5"}
              </span>
            </div>
            <p className="text-xs text-[var(--text-muted)] mt-1">
              Deep semantic refactoring plans with structured JSON output, real-world analogies, and validated diffs.
            </p>
            {aiStatus?.gemini_configured && (
              <p className="text-[10px] text-emerald-400 mt-2 font-mono flex items-center gap-1">
                <Check className="h-3 w-3" /> Model: {aiStatus.active_model}
              </p>
            )}
          </div>
        </div>

        {settings.aiProvider === "gemini" && (
          <div className="pt-2 space-y-2 animate-in fade-in-50">
            <label className="text-xs font-semibold text-[var(--text-primary)] flex items-center gap-1.5">
              <Key className="h-3.5 w-3.5 text-[var(--brand-indigo)]" />
              Gemini API Key (loaded from GEMINI_API_KEY environment variable or manual override)
            </label>
            <input
              type="password"
              value={settings.geminiApiKey}
              onChange={(e) => setSettings((s) => ({ ...s, geminiApiKey: e.target.value }))}
              placeholder="AIzaSy... (leave blank to use .env key)"
              className="w-full h-10 px-3 text-xs rounded-app-sm bg-[var(--bg-elevated)] border border-token text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--brand-indigo)] font-mono"
            />
            <div className="flex items-center gap-3 pt-1 flex-wrap">
              <Button
                variant="outline"
                size="sm"
                onClick={handleTestGemini}
                disabled={isTestingKey}
                className="gap-2 text-xs"
              >
                {isTestingKey ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5 text-emerald-400" />}
                Test Gemini Connection
              </Button>
              {testResult && (
                <span className="text-xs font-mono text-[var(--text-muted)] animate-in fade-in-50">
                  {testResult}
                </span>
              )}
            </div>
          </div>
        )}
      </Card>

      {/* Detection Thresholds */}
      <Card className="p-6 space-y-4">
        <div className="flex items-center gap-2 border-b border-token pb-3">
          <div className="h-8 w-8 rounded-full bg-[var(--brand-glow)] text-[var(--brand-indigo)] flex items-center justify-center">
            <Sliders className="h-4 w-4" />
          </div>
          <div>
            <h3 className="text-base font-bold text-[var(--text-primary)]">
              AST Metric Detection Thresholds
            </h3>
            <p className="text-xs text-[var(--text-muted)]">
              Fine-tune sensitivity criteria for flagging legacy anti-patterns.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
          <div>
            <label className="font-medium text-[var(--text-primary)]">
              Long Method Threshold
            </label>
            <div className="flex items-center gap-2 mt-1">
              <input
                type="number"
                value={settings.maxLinesMethod}
                onChange={(e) => setSettings((s) => ({ ...s, maxLinesMethod: Number(e.target.value) }))}
                className="w-full h-9 px-3 rounded-app-sm bg-[var(--bg-elevated)] border border-token text-[var(--text-primary)] font-mono"
              />
              <span className="text-[var(--text-dim)] font-mono">LOC</span>
            </div>
            <p className="text-[10px] text-[var(--text-dim)] mt-1">Default: 50 lines</p>
          </div>

          <div>
            <label className="font-medium text-[var(--text-primary)]">
              Cyclomatic Complexity
            </label>
            <div className="flex items-center gap-2 mt-1">
              <input
                type="number"
                value={settings.maxComplexity}
                onChange={(e) => setSettings((s) => ({ ...s, maxComplexity: Number(e.target.value) }))}
                className="w-full h-9 px-3 rounded-app-sm bg-[var(--bg-elevated)] border border-token text-[var(--text-primary)] font-mono"
              />
              <span className="text-[var(--text-dim)] font-mono">Paths</span>
            </div>
            <p className="text-[10px] text-[var(--text-dim)] mt-1">McCabe threshold: 10</p>
          </div>

          <div>
            <label className="font-medium text-[var(--text-primary)]">
              Max Nesting Depth
            </label>
            <div className="flex items-center gap-2 mt-1">
              <input
                type="number"
                value={settings.maxNestingDepth}
                onChange={(e) => setSettings((s) => ({ ...s, maxNestingDepth: Number(e.target.value) }))}
                className="w-full h-9 px-3 rounded-app-sm bg-[var(--bg-elevated)] border border-token text-[var(--text-primary)] font-mono"
              />
              <span className="text-[var(--text-dim)] font-mono">Levels</span>
            </div>
            <p className="text-[10px] text-[var(--text-dim)] mt-1">Arrow anti-pattern: 4</p>
          </div>

          <div>
            <label className="font-medium text-[var(--text-primary)]">
              Long Parameter List
            </label>
            <div className="flex items-center gap-2 mt-1">
              <input
                type="number"
                value={settings.maxParameters}
                onChange={(e) => setSettings((s) => ({ ...s, maxParameters: Number(e.target.value) }))}
                className="w-full h-9 px-3 rounded-app-sm bg-[var(--bg-elevated)] border border-token text-[var(--text-primary)] font-mono"
              />
              <span className="text-[var(--text-dim)] font-mono">Args</span>
            </div>
            <p className="text-[10px] text-[var(--text-dim)] mt-1">Clean code limit: 5</p>
          </div>

          <div>
            <label className="font-medium text-[var(--text-primary)]">
              Max Module Coupling
            </label>
            <div className="flex items-center gap-2 mt-1">
              <input
                type="number"
                value={settings.maxCoupling}
                onChange={(e) => setSettings((s) => ({ ...s, maxCoupling: Number(e.target.value) }))}
                className="w-full h-9 px-3 rounded-app-sm bg-[var(--bg-elevated)] border border-token text-[var(--text-primary)] font-mono"
              />
              <span className="text-[var(--text-dim)] font-mono">Fan-out</span>
            </div>
            <p className="text-[10px] text-[var(--text-dim)] mt-1">Max imports: 8</p>
          </div>

          <div>
            <label className="font-medium text-[var(--text-primary)]">
              Sandbox Validation Timeout
            </label>
            <div className="flex items-center gap-2 mt-1">
              <input
                type="number"
                value={settings.sandboxTimeoutSec}
                onChange={(e) => setSettings((s) => ({ ...s, sandboxTimeoutSec: Number(e.target.value) }))}
                className="w-full h-9 px-3 rounded-app-sm bg-[var(--bg-elevated)] border border-token text-[var(--text-primary)] font-mono"
              />
              <span className="text-[var(--text-dim)] font-mono">Sec</span>
            </div>
            <p className="text-[10px] text-[var(--text-dim)] mt-1">Prevents runaway tests: 10s</p>
          </div>
        </div>
      </Card>

      {/* File Exclusions */}
      <Card className="p-6 space-y-4">
        <div className="flex items-center gap-2 border-b border-token pb-3">
          <div className="h-8 w-8 rounded-full bg-[var(--brand-glow)] text-[var(--brand-teal)] flex items-center justify-center">
            <FolderMinus className="h-4 w-4" />
          </div>
          <div>
            <h3 className="text-base font-bold text-[var(--text-primary)]">
              Repository Exclusions & File Filters
            </h3>
            <p className="text-xs text-[var(--text-muted)]">
              Glob patterns excluded from AST intake, smell analysis, and token window calculation.
            </p>
          </div>
        </div>

        <div className="flex gap-2">
          <input
            type="text"
            value={newExclusion}
            onChange={(e) => setNewExclusion(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && addExclusion()}
            placeholder="e.g. tests/**, vendor/**, *.spec.ts"
            className="flex-1 h-9 px-3 text-xs rounded-app-sm bg-[var(--bg-elevated)] border border-token text-[var(--text-primary)] font-mono"
          />
          <Button onClick={addExclusion} variant="secondary" size="sm">
            Add Pattern
          </Button>
        </div>

        <div className="flex flex-wrap gap-2 pt-2">
          {settings.exclusions.map((pat) => (
            <span
              key={pat}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-mono bg-[var(--bg-elevated)] border border-token text-[var(--text-primary)]"
            >
              <span>{pat}</span>
              <button
                onClick={() => removeExclusion(pat)}
                className="text-[var(--text-dim)] hover:text-[var(--severity-critical)] cursor-pointer text-xs ml-1"
              >
                ×
              </button>
            </span>
          ))}
        </div>
      </Card>

      {/* Privacy & Safety Guarantees */}
      <Card glass className="p-6 space-y-3">
        <div className="flex items-center gap-2 border-b border-token pb-2">
          <Shield className="h-5 w-5 text-[var(--semantic-success)]" />
          <h3 className="text-sm font-bold text-[var(--text-primary)]">
            Review-First & Privacy Safeguards
          </h3>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs text-[var(--text-muted)]">
          <div className="p-3 rounded-app-sm bg-[var(--bg-surface)] border border-token space-y-1">
            <span className="font-bold text-[var(--text-primary)] flex items-center gap-1.5">
              <Lock className="h-3.5 w-3.5 text-[var(--semantic-success)]" />
              Zero Direct Auto-Apply
            </span>
            <p>Every refactor patch requires explicit user approval. Originals are backed up before applying, and Undo is always available.</p>
          </div>

          <div className="p-3 rounded-app-sm bg-[var(--bg-surface)] border border-token space-y-1">
            <span className="font-bold text-[var(--text-primary)] flex items-center gap-1.5">
              <Shield className="h-3.5 w-3.5 text-[var(--brand-teal)]" />
              Mandatory Token Masking
            </span>
            <p>Database passwords, Stripe keys, GitHub tokens, and AWS credentials are automatically redacted before sending code to any AI model.</p>
          </div>
        </div>
      </Card>
    </div>
  )
}
