import { useState, useEffect } from "react"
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
  CheckCircle2,
  Loader2,
  Undo2
} from "lucide-react"
import { Card } from "@/components/ui/Card"
import { Button } from "@/components/ui/Button"
import { Badge } from "@/components/ui/Badge"
import { SeverityBadge } from "@/components/ui/SeverityBadge"
import { apiClient, type Finding, type Suggestion, type ValidationResult } from "@/lib/api-client"
import { useTheme } from "@/hooks/useTheme"

export function SuggestionReviewPage() {
  const { id } = useParams()
  const { theme } = useTheme()

  const [finding, setFinding] = useState<Finding | null>(null)
  const [suggestion, setSuggestion] = useState<Suggestion | null>(null)
  const [originalCode, setOriginalCode] = useState<string>("")
  const [modifiedCode, setModifiedCode] = useState<string>("")
  const [isLoading, setIsLoading] = useState(true)
  const [isRegenerating, setIsRegenerating] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const [decision, setDecision] = useState<"UNVERIFIED" | "ACCEPTED" | "REJECTED" | "DEFERRED">("UNVERIFIED")
  const [isValidating, setIsValidating] = useState(false)
  const [validationResult, setValidationResult] = useState<ValidationResult | null>(null)
  const [statusNotice, setStatusNotice] = useState<string | null>(null)

  const getUserSettings = () => {
    try {
      const raw = localStorage.getItem("refactormind_settings")
      if (raw) return JSON.parse(raw)
    } catch {
      // ignore invalid JSON
    }
    return { aiProvider: "auto", beginnerMode: true }
  }

  const deriveModifiedCode = (s: Suggestion, orig: string, ruleId: string): string => {
    if (s.modified_code && s.modified_code.trim()) {
      return s.modified_code
    }
    if (s.unified_diff) {
      const added = s.unified_diff
        .split("\n")
        .filter((line) => line.startsWith("+") && !line.startsWith("+++"))
        .map((line) => line.substring(1))
      if (added.length > 0) {
        return added.join("\n")
      }
    }
    return `# No diff lines returned for ${ruleId}\n${orig}`
  }

  const loadSuggestion = async (providerOverride?: string) => {
    setIsLoading(true)
    setError(null)
    try {
      let f: Finding | null = null
      if (!id || id === "latest") {
        f = await apiClient.getLatestFinding()
      } else {
        f = await apiClient.getFinding(id).catch(() => null)
      }

      if (!f) {
        setError("Finding not found in database. Run a scan to generate findings.")
        setIsLoading(false)
        return
      }

      setFinding(f)
      const userCfg = getUserSettings()
      const preferredProvider =
        providerOverride ||
        (userCfg.aiProvider === "offline" ? "offline_demo" : "auto")

      const s = await apiClient.createSuggestion(f.id, {
        provider: preferredProvider,
        beginner_mode: userCfg.beginnerMode ?? true,
      })
      setSuggestion(s)
      setDecision(s.status)

      const snip = await apiClient.getFindingSnippet(f.id).catch(() => null)
      const orig = snip?.bounded_snippet || ""
      setOriginalCode(orig)
      setModifiedCode(deriveModifiedCode(s, orig, f.rule_id))
    } catch (err: any) {
      console.error("Failed to load suggestion from backend:", err)
      setError(err.message || "Failed to generate AI suggestion.")
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    loadSuggestion()
  }, [id])

  const handleRegenerate = async (provider: "gemini" | "offline_demo") => {
    if (!finding || !suggestion) return
    setIsRegenerating(true)
    try {
      const userCfg = getUserSettings()
      const s = await apiClient.regenerateSuggestion(suggestion.id, {
        provider,
        beginner_mode: userCfg.beginnerMode ?? true,
      })
      setSuggestion(s)
      setDecision(s.status)
      if (provider === "gemini" && s.provider !== "gemini") {
        setStatusNotice("Google Gemini API was unavailable or timed out; fell back to the Offline Rule Engine.")
      } else {
        setStatusNotice(
          `Regenerated suggestion using ${s.provider === "gemini" ? "Google Gemini AI" : "Offline Rule Engine"}.`
        )
      }
      setModifiedCode(deriveModifiedCode(s, originalCode, finding.rule_id))
    } catch (err: any) {
      setStatusNotice(`Failed to regenerate: ${err.message}`)
    } finally {
      setIsRegenerating(false)
    }
  }

  const handleDecision = async (newDecision: "ACCEPT" | "REJECT" | "DEFER") => {
    if (!suggestion) return
    try {
      const updated = await apiClient.recordDecision(suggestion.id, newDecision)
      setSuggestion(updated)
      setDecision(updated.status)
      setStatusNotice(`Decision recorded: ${updated.status}. Original state is backed up.`)
    } catch (err: any) {
      setStatusNotice(`Error recording decision: ${err.message || "Backend request failed."}`)
    }
  }

  const handleUndo = async () => {
    if (!suggestion) return
    try {
      const updated = await apiClient.undoDecision(suggestion.id)
      setSuggestion(updated)
      setDecision(updated.status)
      setStatusNotice("Decision reverted. Codebase restored to working snapshot.")
    } catch (err: any) {
      setStatusNotice(`Error reverting decision: ${err.message || "Backend request failed."}`)
    }
  }

  const handleValidate = async () => {
    if (!suggestion) return
    setIsValidating(true)
    try {
      const res = await apiClient.runValidation(suggestion.id)
      setValidationResult(res)
    } catch (err: any) {
      setValidationResult(null)
      setStatusNotice(`Sandboxed validation failed: ${err.message || "Backend request failed."}`)
    } finally {
      setIsValidating(false)
    }
  }

  if (error || (!isLoading && !finding)) {
    return (
      <div className="py-24 text-center space-y-4 max-w-md mx-auto">
        <AlertTriangle className="h-10 w-10 text-[var(--severity-critical)] mx-auto" />
        <h3 className="text-lg font-bold text-[var(--text-primary)]">Finding Not Found</h3>
        <p className="text-xs text-[var(--text-muted)]">{error || "Could not retrieve finding."}</p>
        <Link to="/app">
          <Button variant="default" size="sm">Back to Dashboard</Button>
        </Link>
      </div>
    )
  }

  if (isLoading || !finding || !suggestion) {
    return (
      <div className="py-24 text-center space-y-3 max-w-md mx-auto">
        <Loader2 className="h-8 w-8 animate-spin text-[var(--brand-indigo)] mx-auto" />
        <p className="text-xs text-[var(--text-muted)] font-mono">Loading diff proposal & review candidate...</p>
      </div>
    )
  }

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      {/* Navigation & Header */}
      <div className="flex items-center justify-between">
        <Link
          to={`/app/runs/${finding.run_id}`}
          className="text-xs text-[var(--text-muted)] hover:text-[var(--text-primary)] flex items-center gap-1 transition-colors"
        >
          <ArrowLeft className="h-4 w-4" /> Back to Run Findings
        </Link>
        <span className="text-xs font-mono text-[var(--text-dim)]">
          Target: {finding.file_path}:{finding.line_start}–{finding.line_end}
        </span>
      </div>

      {/* Review Banner */}
      <Card glass className="p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1 flex-wrap">
              <Badge variant="brand" className="font-mono text-[10px]">
                {finding.rule_id}
              </Badge>
              <SeverityBadge severity={finding.severity as any} />
              <span className={`px-2 py-0.5 rounded text-[10px] font-semibold ${
                decision === "ACCEPTED"
                  ? "bg-[var(--semantic-success-bg)] text-[var(--semantic-success)]"
                  : decision === "REJECTED"
                  ? "bg-[var(--severity-critical-bg)] text-[var(--severity-critical)]"
                  : "bg-[var(--brand-glow)] text-[var(--brand-indigo)]"
              }`}>
                {decision === "ACCEPTED" ? "Patch Approved" : decision === "REJECTED" ? "Rejected" : decision === "DEFERRED" ? "Deferred" : "Unverified Candidate"}
              </span>
              {suggestion.provider === "gemini" ? (
                <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 flex items-center gap-1">
                  <Sparkles className="h-3 w-3" /> Google Gemini (Live AI)
                </span>
              ) : (
                <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-[var(--bg-elevated)] text-[var(--text-muted)] border border-token">
                  Offline Rule Engine
                </span>
              )}
            </div>
            <h1 className="text-xl font-bold text-[var(--text-primary)]">
              {suggestion.title}
            </h1>
            <p className="text-xs text-[var(--text-muted)] mt-1 max-w-2xl">
              {suggestion.rationale}
            </p>
            {suggestion.analogy && (
              <div className="mt-3 p-3 rounded-app-sm bg-[var(--brand-glow)]/40 border border-[var(--brand-indigo)]/30 text-xs text-[var(--text-primary)] max-w-2xl">
                <span className="font-semibold text-[var(--brand-indigo)]">Beginner Analogy: </span>
                {suggestion.analogy}
              </div>
            )}
          </div>

          {/* Action Decision Buttons */}
          <div className="flex items-center gap-2.5 flex-wrap">
            {decision !== "UNVERIFIED" ? (
              <Button variant="outline" size="sm" onClick={handleUndo} className="gap-1.5">
                <Undo2 className="h-4 w-4" /> Undo Decision
              </Button>
            ) : (
              <>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleDecision("DEFER")}
                  className="gap-1 text-xs"
                >
                  <Clock className="h-3.5 w-3.5" /> Defer
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => handleDecision("REJECT")}
                  className="gap-1 text-xs text-[var(--severity-critical)] hover:bg-[var(--severity-critical-bg)]"
                >
                  <X className="h-3.5 w-3.5" /> Reject
                </Button>
                <Button
                  variant="default"
                  size="sm"
                  onClick={() => handleDecision("ACCEPT")}
                  className="gap-1 text-xs bg-[var(--semantic-success)] hover:bg-[var(--semantic-success)]/90 text-white"
                >
                  <Check className="h-3.5 w-3.5" /> Accept Patch
                </Button>
              </>
            )}
          </div>
        </div>

        {/* AI Model Controls */}
        <div className="flex items-center gap-2 mt-4 pt-3 border-t border-token/40 flex-wrap">
          <span className="text-[11px] text-[var(--text-muted)]">AI Engine:</span>
          <Button
            variant="outline"
            size="sm"
            disabled={isRegenerating}
            onClick={() => handleRegenerate("gemini")}
            className="h-7 text-xs gap-1.5"
          >
            {isRegenerating ? <Loader2 className="h-3 w-3 animate-spin" /> : <Sparkles className="h-3 w-3 text-emerald-400" />}
            Regenerate with Gemini AI
          </Button>
          <Button
            variant="ghost"
            size="sm"
            disabled={isRegenerating}
            onClick={() => handleRegenerate("offline_demo")}
            className="h-7 text-xs text-[var(--text-muted)] hover:text-[var(--text-primary)]"
          >
            Regenerate with Offline Engine
          </Button>
        </div>

        {statusNotice && (
          <div className="mt-4 p-3 rounded-app-sm bg-[var(--bg-elevated)] border border-token text-xs text-[var(--brand-teal)] flex items-center justify-between">
            <span>{statusNotice}</span>
            <Button variant="ghost" size="sm" className="h-6 text-[10px]" onClick={() => setStatusNotice(null)}>
              Dismiss
            </Button>
          </div>
        )}
      </Card>

      {/* Validation Sandbox Panel */}
      <Card className="p-4 border-token bg-[var(--bg-surface)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-full bg-[var(--brand-glow)] text-[var(--brand-teal)] flex items-center justify-center shrink-0">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-[var(--text-primary)]">
              Sandbox Compilation & Validation
            </h3>
            <p className="text-xs text-[var(--text-muted)]">
              Runs syntax verification (`py_compile` / `node --check`). Honest truthfulness: no tests means "limited", never false passed.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {validationResult && (
            <div className="text-xs font-mono px-3 py-1.5 rounded-app-sm bg-[var(--bg-elevated)] border border-token flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-[var(--brand-teal)]" />
              <span>Syntax: {validationResult.syntax_check} | Outcome: {validationResult.outcome}</span>
            </div>
          )}
          <Button
            variant="outline"
            size="sm"
            onClick={handleValidate}
            disabled={isValidating}
            className="gap-2 shrink-0"
          >
            {isValidating ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Terminal className="h-3.5 w-3.5" />}
            Run Sandboxed Validation
          </Button>
        </div>
      </Card>

      {/* Monaco Side-by-Side Diff Editor */}
      <Card className="p-0 overflow-hidden border-token shadow-soft">
        <div className="h-11 bg-[var(--bg-surface)] px-4 border-b border-token flex items-center justify-between text-xs font-mono">
          <div className="flex items-center gap-6">
            <span className="text-[var(--severity-critical)] font-semibold flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-[var(--severity-critical)]" />
              Original Legacy Code
            </span>
            <span className="text-[var(--semantic-success)] font-semibold flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-[var(--semantic-success)]" />
              RefactorMind Proposed Candidate
            </span>
          </div>
          <span className="text-[var(--text-dim)]">{finding.file_path}</span>
        </div>

        <div className="h-[460px]">
          <DiffEditor
            height="100%"
            language={finding.language || "python"}
            theme={theme === "dark" ? "vs-dark" : "light"}
            original={originalCode}
            modified={modifiedCode}
            options={{
              readOnly: true,
              minimap: { enabled: false },
              fontSize: 12,
              lineNumbers: "on",
              renderSideBySide: true,
              scrollBeyondLastLine: false,
              wordWrap: "on",
            }}
          />
        </div>

        {/* Footer Note */}
        <div className="p-3 bg-[var(--bg-elevated)] border-t border-token text-[11px] text-[var(--text-muted)] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-3.5 w-3.5 text-[var(--severity-medium)]" />
            <span>Risks: {suggestion.risks}</span>
          </div>
          <span className="font-mono text-[10px] text-[var(--text-dim)]">
            Provider: {suggestion.provider}
          </span>
        </div>
      </Card>
    </div>
  )
}
