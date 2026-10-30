import { useState } from "react"
import { useParams, Link } from "react-router-dom"
import { DiffEditor } from "@monaco-editor/react"
import {
  Check,
  X,
  Clock,
  RotateCcw,
  Sparkles,
  AlertTriangle,
  ShieldCheck,
  ArrowLeft,
  Terminal,
  CheckCircle2
} from "lucide-react"
import { Card } from "@/components/ui/Card"
import { Button } from "@/components/ui/Button"
import { Badge } from "@/components/ui/Badge"
import { mockSuggestions, mockFindings } from "@/lib/mock-data"
import { useTheme } from "@/hooks/useTheme"

export function SuggestionReviewPage() {
  const { id } = useParams()
  const { theme } = useTheme()
  const findingId = id || "find-1"
  const finding = mockFindings.find((f) => f.id === findingId) || mockFindings[0]
  const suggestion = mockSuggestions[finding.id] || mockSuggestions["find-1"]

  const [decision, setDecision] = useState<"pending" | "accepted" | "rejected" | "deferred">("pending")
  const [isValidating, setIsValidating] = useState(false)
  const [validationResult, setValidationResult] = useState<string | null>(null)

  const handleValidate = () => {
    setIsValidating(true)
    setTimeout(() => {
      setIsValidating(false)
      setValidationResult("Passed: python -m py_compile syntax verified. 0 runtime syntax errors.")
    }, 1200)
  }

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      {/* Navigation & Header */}
      <div className="flex items-center justify-between">
        <Link
          to="/app/runs/run-101"
          className="text-xs text-[var(--text-muted)] hover:text-[var(--text-primary)] flex items-center gap-1 transition-colors"
        >
          <ArrowLeft className="h-4 w-4" /> Back to Run Findings
        </Link>
        <span className="text-xs font-mono text-[var(--text-dim)]">
          Target: {finding.file}:{finding.lineStart}
        </span>
      </div>

      {/* Review Banner */}
      <Card glass className="p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <Badge variant="brand" className="font-mono text-[10px]">
                {finding.ruleId}
              </Badge>
              <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-[var(--severity-critical-bg)] text-[var(--severity-critical)]">
                Unverified Candidate
              </span>
            </div>
            <h1 className="text-xl font-bold text-[var(--text-primary)]">
              {suggestion.summary}
            </h1>
            <p className="text-xs text-[var(--text-muted)] mt-1">
              {suggestion.rationale}
            </p>
          </div>

          {/* Action buttons */}
          <div className="flex items-center gap-2 shrink-0">
            {decision === "pending" ? (
              <>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setDecision("rejected")}
                  className="text-xs gap-1"
                >
                  <X className="h-3.5 w-3.5 text-[var(--severity-critical)]" /> Reject
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => setDecision("deferred")}
                  className="text-xs gap-1"
                >
                  <Clock className="h-3.5 w-3.5 text-[var(--text-muted)]" /> Defer
                </Button>
                <Button
                  variant="default"
                  size="sm"
                  onClick={() => setDecision("accepted")}
                  className="text-xs gap-1 bg-[var(--semantic-success)] hover:opacity-90"
                >
                  <Check className="h-3.5 w-3.5" /> Accept Patch
                </Button>
              </>
            ) : (
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold uppercase px-2.5 py-1 rounded bg-[var(--bg-elevated)] border border-token">
                  Status: {decision}
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setDecision("pending")}
                  className="text-xs gap-1"
                >
                  <RotateCcw className="h-3 w-3" /> Undo Decision
                </Button>
              </div>
            )}
          </div>
        </div>
      </Card>

      {/* Monaco Side-by-Side Diff Editor */}
      <Card className="p-0 overflow-hidden border-token shadow-soft">
        <div className="h-10 bg-[var(--bg-surface)] px-4 border-b border-token flex items-center justify-between text-xs">
          <span className="font-mono text-[var(--text-muted)]">
            Original (Legacy Snapshot)
          </span>
          <span className="font-semibold text-[var(--brand-teal)]">
            RefactorMind AI Proposed Unified Diff
          </span>
        </div>

        <div className="h-[380px]">
          <DiffEditor
            height="100%"
            language="python"
            theme={theme === "dark" ? "vs-dark" : "light"}
            original={suggestion.originalSnippet}
            modified={suggestion.proposedSnippet}
            options={{
              readOnly: true,
              renderSideBySide: true,
              fontSize: 12,
              minimap: { enabled: false },
              scrollBeyondLastLine: false,
            }}
          />
        </div>
      </Card>

      {/* Validation Sandbox Panel */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card className="p-5 space-y-3">
          <h3 className="text-sm font-semibold text-[var(--text-primary)] flex items-center gap-2">
            <Terminal className="h-4 w-4 text-[var(--brand-indigo)]" />
            Sandboxed Validation Run
          </h3>
          <p className="text-xs text-[var(--text-muted)]">
            Simulates applying the patch in an isolated temporary workspace and running syntax compilers with resource limits.
          </p>

          <div className="pt-2">
            <Button
              variant="secondary"
              size="sm"
              loading={isValidating}
              onClick={handleValidate}
              className="text-xs gap-2"
            >
              <ShieldCheck className="h-4 w-4 text-[var(--semantic-success)]" />
              Run Syntax & Type Check
            </Button>
          </div>

          {validationResult && (
            <div className="p-3 rounded-app-sm bg-[var(--semantic-success-bg)] border border-[var(--semantic-success-border)] text-[var(--semantic-success)] text-xs flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>{validationResult}</span>
            </div>
          )}
        </Card>

        <Card className="p-5 space-y-3">
          <h3 className="text-sm font-semibold text-[var(--text-primary)] flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 text-[var(--severity-high)]" />
            Risks & Assumptions
          </h3>
          <ul className="space-y-1.5 text-xs text-[var(--text-muted)]">
            {suggestion.risksAndAssumptions.map((risk, i) => (
              <li key={i} className="flex items-start gap-2">
                <span className="text-[var(--severity-high)]">•</span>
                <span>{risk}</span>
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </div>
  )
}
