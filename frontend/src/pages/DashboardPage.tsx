import { useState, useEffect } from "react"
import { Link } from "react-router-dom"
import {
  FileCode2,
  AlertTriangle,
  Zap,
  ArrowUpRight,
  Plus,
  Clock,
  Layers,
  Sparkles,
  ShieldCheck,
  TrendingUp,
  FolderArchive,
  Loader2,
  Flame,
  CheckCircle2
} from "lucide-react"
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/Card"
import { Button } from "@/components/ui/Button"
import { ScoreRing } from "@/components/ui/ScoreRing"
import { SeverityBadge } from "@/components/ui/SeverityBadge"
import { SimpleTooltip } from "@/components/ui/Tooltip"
import { apiClient, type Project, type Finding, type AnalysisRun } from "@/lib/api-client"
import { mockProjects, mockFindings } from "@/lib/mock-data"

export function DashboardPage() {
  const [projects, setProjects] = useState<Project[]>([])
  const [recentRuns, setRecentRuns] = useState<Record<string, AnalysisRun>>({})
  const [quickWins, setQuickWins] = useState<Finding[]>([])
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    let isMounted = true

    async function loadDashboard() {
      setIsLoading(true)
      try {
        const projs = await apiClient.getProjects()
        if (!isMounted) return
        setProjects(projs)

        // For each project, fetch history to get latest run & findings
        const runsMap: Record<string, AnalysisRun> = {}
        let allRecentFindings: Finding[] = []

        for (const p of projs.slice(0, 5)) {
          try {
            const hist = await apiClient.getProjectHistory(p.id)
            if (hist.length > 0) {
              const latest = hist[0]
              runsMap[p.id] = latest
              if (latest.status === "COMPLETED") {
                const f = await apiClient.getFindings(latest.id)
                allRecentFindings = [...allRecentFindings, ...f]
              }
            }
          } catch {
            // Ignore individual history fetch errors
          }
        }

        if (isMounted) {
          setRecentRuns(runsMap)
          // Extract top quick wins
          const sorted = allRecentFindings.sort((a, b) => b.priority_score - a.priority_score)
          setQuickWins(sorted.slice(0, 5))
        }
      } catch (err) {
        console.warn("Using fallback mock data for dashboard:", err)
        if (isMounted) {
          setProjects(
            mockProjects.map((mp) => ({
              id: mp.id,
              name: mp.name,
              description: mp.description,
              source_type: "sample",
              created_at: new Date().toISOString(),
            }))
          )
          const mappedQW: Finding[] = mockFindings.slice(0, 5).map((f) => ({
            id: f.id,
            run_id: "run-101",
            rule_id: f.ruleId,
            language: "python",
            severity: f.severity as any,
            confidence: f.confidence as any,
            file_path: f.file,
            line_start: f.lineStart,
            line_end: f.lineEnd,
            affected_symbol: f.title,
            description: f.plainEnglishSummary,
            evidence_json: {},
            priority_score: 85,
            status: "OPEN",
          }))
          setQuickWins(mappedQW)
        }
      } finally {
        if (isMounted) setIsLoading(false)
      }
    }

    loadDashboard()
    return () => {
      isMounted = false
    }
  }, [])

  const totalScanned = projects.length
  const latestRun = Object.values(recentRuns)[0]
  const currentHealth = latestRun ? latestRun.health_score : 68.0
  const currentGrade = latestRun ? latestRun.health_grade : "C+"

  return (
    <div className="space-y-8 max-w-7xl mx-auto">
      {/* Header & Quick Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-token">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[var(--text-primary)]">
            Engineering Dashboard
          </h1>
          <p className="text-sm text-[var(--text-muted)] mt-1">
            Review-first legacy code inspection and technical debt intelligence.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Link to="/app/new">
            <Button variant="default" size="sm" className="gap-2">
              <Plus className="h-4 w-4" />
              Scan New Project
            </Button>
          </Link>
        </div>
      </div>

      {/* KPI Stats Cards Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="p-5 flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-[var(--text-muted)] uppercase tracking-wider">
              Scanned Projects
            </p>
            <h3 className="text-2xl font-bold text-[var(--text-primary)] mt-1">
              {isLoading ? "-" : totalScanned}
            </h3>
            <p className="text-xs text-[var(--text-dim)] mt-1 flex items-center gap-1">
              <Layers className="h-3 w-3 text-[var(--brand-teal)]" /> Python & JS/TS active
            </p>
          </div>
          <div className="h-12 w-12 rounded-app-sm bg-[var(--bg-elevated)] flex items-center justify-center text-[var(--brand-indigo)]">
            <FileCode2 className="h-6 w-6" />
          </div>
        </Card>

        <Card className="p-5 flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-[var(--text-muted)] uppercase tracking-wider">
              Latest Health Score
            </p>
            <h3 className="text-2xl font-bold text-[var(--text-primary)] mt-1 flex items-baseline gap-1">
              {isLoading ? "-" : `${currentHealth}/100`}
              <span className="text-xs text-[var(--brand-teal)] font-mono">({currentGrade})</span>
            </h3>
            <p className="text-xs text-[var(--text-dim)] mt-1">
              Formula: 100 - (penalties / KLOC)
            </p>
          </div>
          <ScoreRing score={currentHealth} grade={currentGrade as any} size={48} strokeWidth={4} />
        </Card>

        <Card className="p-5 flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-[var(--text-muted)] uppercase tracking-wider">
              High Impact Smells
            </p>
            <h3 className="text-2xl font-bold text-[var(--severity-critical)] mt-1">
              {isLoading ? "-" : (latestRun?.summary?.critical_count ?? 2) + (latestRun?.summary?.high_count ?? 4)}
            </h3>
            <p className="text-xs text-[var(--text-dim)] mt-1">
              Critical & High architecture smells
            </p>
          </div>
          <div className="h-12 w-12 rounded-app-sm bg-[var(--severity-critical-bg)] flex items-center justify-center text-[var(--severity-critical)]">
            <AlertTriangle className="h-6 w-6" />
          </div>
        </Card>

        <Card className="p-5 flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-[var(--text-muted)] uppercase tracking-wider">
              Estimated Tech Debt
            </p>
            <h3 className="text-2xl font-bold text-[var(--brand-teal)] mt-1">
              {isLoading ? "-" : `~${latestRun?.tech_debt_hours ?? 14.5} hrs`}
            </h3>
            <p className="text-xs text-[var(--text-dim)] mt-1">
              Remediation planning effort
            </p>
          </div>
          <div className="h-12 w-12 rounded-app-sm bg-[var(--brand-glow)] flex items-center justify-center text-[var(--brand-teal)]">
            <Clock className="h-6 w-6" />
          </div>
        </Card>
      </div>

      {/* Main Grid: Projects List & Top 5 Quick Wins */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Projects Overview (7 cols) */}
        <div className="lg:col-span-7 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-[var(--text-primary)] flex items-center gap-2">
              <FolderArchive className="h-5 w-5 text-[var(--brand-indigo)]" />
              Repositories & Codebases
            </h2>
            <Link
              to="/app/new"
              className="text-xs text-[var(--brand-indigo)] hover:underline font-semibold"
            >
              + Add Repository
            </Link>
          </div>

          {isLoading ? (
            <div className="p-12 text-center space-y-3">
              <Loader2 className="h-8 w-8 animate-spin text-[var(--brand-indigo)] mx-auto" />
              <p className="text-xs text-[var(--text-muted)]">Loading repository snapshots...</p>
            </div>
          ) : projects.length === 0 ? (
            <Card className="p-8 text-center space-y-4">
              <FolderArchive className="h-12 w-12 text-[var(--text-dim)] mx-auto" />
              <div>
                <h3 className="text-base font-bold text-[var(--text-primary)]">No codebases scanned yet</h3>
                <p className="text-xs text-[var(--text-muted)] mt-1">
                  Start by scanning one of our planted legacy benchmarks or uploading an archive.
                </p>
              </div>
              <Link to="/app/new">
                <Button variant="default" size="sm">
                  Try Sample Project
                </Button>
              </Link>
            </Card>
          ) : (
            <div className="space-y-3">
              {projects.map((p) => {
                const pRun = recentRuns[p.id]
                const runLink = pRun ? `/app/runs/${pRun.id}` : `/app/new`

                return (
                  <Card key={p.id} className="p-4 hover:border-token transition-all">
                    <div className="flex items-start justify-between gap-4">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <h3 className="text-sm font-bold text-[var(--text-primary)]">{p.name}</h3>
                          <span className="text-[10px] uppercase font-mono px-1.5 py-0.5 rounded bg-[var(--bg-elevated)] text-[var(--brand-indigo)]">
                            {p.source_type}
                          </span>
                        </div>
                        <p className="text-xs text-[var(--text-muted)] line-clamp-1">
                          {p.description || "No description provided."}
                        </p>
                        <div className="flex items-center gap-3 text-[11px] text-[var(--text-dim)] pt-1">
                          <span>ID: {p.id.slice(0, 8)}</span>
                          <span>•</span>
                          <span>Created {new Date(p.created_at).toLocaleDateString()}</span>
                        </div>
                      </div>

                      <div className="flex items-center gap-3 shrink-0">
                        {pRun && (
                          <div className="text-right">
                            <span className="text-sm font-bold text-[var(--text-primary)]">
                              {pRun.health_score}/100
                            </span>
                            <span className="block text-[10px] text-[var(--text-dim)]">
                              Grade {pRun.health_grade}
                            </span>
                          </div>
                        )}
                        <Link to={runLink}>
                          <Button variant="outline" size="sm" className="gap-1.5">
                            Inspect <ArrowUpRight className="h-3.5 w-3.5" />
                          </Button>
                        </Link>
                      </div>
                    </div>
                  </Card>
                )
              })}
            </div>
          )}
        </div>

        {/* Right Column: Top 5 Quick Wins (5 cols) */}
        <div className="lg:col-span-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-[var(--text-primary)] flex items-center gap-2">
              <Flame className="h-5 w-5 text-[var(--severity-high)]" />
              Top 5 Quick Wins
            </h2>
            <span className="text-xs text-[var(--text-dim)]">High impact / low effort</span>
          </div>

          <div className="space-y-2.5">
            {quickWins.length === 0 ? (
              <Card className="p-6 text-center space-y-2">
                <CheckCircle2 className="h-8 w-8 text-[var(--semantic-success)] mx-auto" />
                <p className="text-xs text-[var(--text-muted)]">
                  Scan a project to extract prioritized low-effort, high-impact fixes.
                </p>
              </Card>
            ) : (
              quickWins.map((qw, idx) => (
                <Card
                  key={qw.id || idx}
                  className="p-3.5 hover:border-[var(--brand-indigo)] transition-all bg-[var(--bg-surface)]"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="h-4 w-4 rounded-full bg-[var(--brand-glow)] text-[var(--brand-indigo)] font-bold text-[10px] flex items-center justify-center">
                          #{idx + 1}
                        </span>
                        <SeverityBadge severity={qw.severity as any} />
                        <span className="font-mono font-bold text-xs text-[var(--text-primary)]">
                          {qw.rule_id}
                        </span>
                      </div>
                      <p className="text-xs text-[var(--text-muted)] line-clamp-1">
                        {qw.description}
                      </p>
                      <p className="text-[10px] font-mono text-[var(--text-dim)]">
                        {qw.file_path}:{qw.line_start}
                      </p>
                    </div>

                    <Link to={`/app/suggestions/${qw.id}`} className="shrink-0">
                      <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                        <ArrowUpRight className="h-4 w-4 text-[var(--brand-indigo)]" />
                      </Button>
                    </Link>
                  </div>
                </Card>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
