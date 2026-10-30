import { useState } from "react"
import { Settings, Shield, Cpu, Key, Sliders, Check } from "lucide-react"
import { Card } from "@/components/ui/Card"
import { Button } from "@/components/ui/Button"

export function SettingsPage() {
  const [provider, setProvider] = useState<"gemini" | "offline">("offline")
  const [beginnerMode, setBeginnerMode] = useState(true)
  const [maxLinesMethod, setMaxLinesMethod] = useState(50)
  const [maxComplexity, setMaxComplexity] = useState(10)
  const [apiKey, setApiKey] = useState("")
  const [saved, setSaved] = useState(false)

  const handleSave = () => {
    setSaved(true)
    setTimeout(() => setSaved(false), 2000)
  }

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[var(--text-primary)] flex items-center gap-2">
          <Settings className="h-6 w-6 text-[var(--brand-indigo)]" />
          Settings & Engine Configuration
        </h1>
        <p className="text-sm text-[var(--text-muted)] mt-1">
          Manage AI providers, detector thresholds, privacy controls, and beginner explanation modes.
        </p>
      </div>

      {/* AI Provider Configuration */}
      <Card glass className="p-6 space-y-4">
        <h3 className="text-base font-semibold text-[var(--text-primary)] flex items-center gap-2">
          <Cpu className="h-5 w-5 text-[var(--brand-teal)]" />
          AI Refactoring Provider
        </h3>
        <p className="text-xs text-[var(--text-muted)]">
          RefactorMind can run with live Google Gemini API or zero-network Offline Demo Provider.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div
            onClick={() => setProvider("offline")}
            className={`p-4 rounded-app-sm border cursor-pointer transition-all ${
              provider === "offline"
                ? "bg-[var(--brand-glow)] border-[var(--brand-indigo)]"
                : "bg-[var(--bg-elevated)] border-token hover:border-[var(--brand-indigo)]/50"
            }`}
          >
            <div className="flex items-center justify-between mb-1">
              <span className="font-semibold text-sm text-[var(--text-primary)]">
                Offline Demo Provider
              </span>
              <span className="text-[10px] font-mono uppercase px-1.5 py-0.5 rounded bg-[var(--bg-surface)] text-[var(--semantic-success)]">
                No API Key Needed
              </span>
            </div>
            <p className="text-xs text-[var(--text-muted)] mt-1">
              Deterministic templates, manual refactoring plans, and instant local diff generation.
            </p>
          </div>

          <div
            onClick={() => setProvider("gemini")}
            className={`p-4 rounded-app-sm border cursor-pointer transition-all ${
              provider === "gemini"
                ? "bg-[var(--brand-glow)] border-[var(--brand-indigo)]"
                : "bg-[var(--bg-elevated)] border-token hover:border-[var(--brand-indigo)]/50"
            }`}
          >
            <div className="flex items-center justify-between mb-1">
              <span className="font-semibold text-sm text-[var(--text-primary)]">
                Google Gemini API
              </span>
              <span className="text-[10px] font-mono uppercase px-1.5 py-0.5 rounded bg-[var(--bg-surface)] text-[var(--brand-indigo)]">
                Cloud LLM
              </span>
            </div>
            <p className="text-xs text-[var(--text-muted)] mt-1">
              Deep semantic explanations and multi-file contextual refactoring suggestions.
            </p>
          </div>
        </div>

        {provider === "gemini" && (
          <div className="pt-2 space-y-2">
            <label className="text-xs font-semibold text-[var(--text-primary)] flex items-center gap-1.5">
              <Key className="h-3.5 w-3.5 text-[var(--brand-indigo)]" />
              Gemini API Key (loaded from .env or manual input)
            </label>
            <input
              type="password"
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              placeholder="AIzaSy..."
              className="w-full h-10 px-3 text-xs rounded-app-sm bg-[var(--bg-elevated)] border border-token text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--brand-indigo)]"
            />
          </div>
        )}
      </Card>

      {/* Beginner Mode & Presentation Controls */}
      <Card className="p-6 space-y-4">
        <h3 className="text-base font-semibold text-[var(--text-primary)] flex items-center gap-2">
          <Shield className="h-5 w-5 text-[var(--brand-indigo)]" />
          Pedagogy & Privacy Controls
        </h3>

        <div className="flex items-center justify-between py-2 border-b border-subtle">
          <div>
            <p className="text-sm font-medium text-[var(--text-primary)]">
              Beginner-First Mode
            </p>
            <p className="text-xs text-[var(--text-muted)]">
              Automatically provides real-world analogies and glossaries for all anti-patterns.
            </p>
          </div>
          <input
            type="checkbox"
            checked={beginnerMode}
            onChange={(e) => setBeginnerMode(e.target.checked)}
            className="h-4 w-4 rounded accent-[var(--brand-indigo)] cursor-pointer"
          />
        </div>

        <div className="flex items-center justify-between py-2">
          <div>
            <p className="text-sm font-medium text-[var(--text-primary)]">
              Mandatory Code Redaction
            </p>
            <p className="text-xs text-[var(--text-muted)]">
              Secrets, passwords, and API tokens are masked before sending code to any AI model.
            </p>
          </div>
          <span className="text-xs font-mono font-bold text-[var(--semantic-success)]">
            ALWAYS ENFORCED
          </span>
        </div>
      </Card>

      {/* Threshold Configuration */}
      <Card className="p-6 space-y-4">
        <h3 className="text-base font-semibold text-[var(--text-primary)] flex items-center gap-2">
          <Sliders className="h-5 w-5 text-[var(--brand-teal)]" />
          Detector Metric Thresholds
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="text-xs font-medium text-[var(--text-primary)]">
              Long Method Threshold (Lines)
            </label>
            <input
              type="number"
              value={maxLinesMethod}
              onChange={(e) => setMaxLinesMethod(Number(e.target.value))}
              className="mt-1 w-full h-10 px-3 text-xs rounded-app-sm bg-[var(--bg-elevated)] border border-token text-[var(--text-primary)]"
            />
          </div>
          <div>
            <label className="text-xs font-medium text-[var(--text-primary)]">
              Cyclomatic Complexity Warning Level
            </label>
            <input
              type="number"
              value={maxComplexity}
              onChange={(e) => setMaxComplexity(Number(e.target.value))}
              className="mt-1 w-full h-10 px-3 text-xs rounded-app-sm bg-[var(--bg-elevated)] border border-token text-[var(--text-primary)]"
            />
          </div>
        </div>

        <div className="pt-2">
          <Button onClick={handleSave} variant="default" size="sm" className="gap-2">
            {saved ? <Check className="h-4 w-4" /> : null}
            {saved ? "Configuration Saved" : "Save Changes"}
          </Button>
        </div>
      </Card>
    </div>
  )
}
