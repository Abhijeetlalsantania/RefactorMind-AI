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
  TrendingUp
} from "lucide-react"
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/Card"
import { Button } from "@/components/ui/Button"
import { ScoreRing } from "@/components/ui/ScoreRing"
import { SeverityBadge } from "@/components/ui/SeverityBadge"
import { mockProjects, mockFindings } from "@/lib/mock-data"
import { SimpleTooltip } from "@/components/ui/Tooltip"

export function DashboardPage() {
  const quickWins = mockFindings.filter(f => f.isQuickWin).slice(0, 5)
  const totalFindings = mockFindings.length
  const criticalFindings = mockFindings.filter(f => f.severity === "critical").length
  const highFindings = mockFindings.filter(f => f.severity === "high").length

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
              {mockProjects.length}
            </h3>
            <p className="text-xs text-[var(--text-dim)] mt-1 flex items-center gap-1">
              <Layers className="h-3 w-3 text-[var(--brand-teal)]" /> 2 languages active
            </p>
          </div>
          <div className="h-12 w-12 rounded-app-sm bg-[var(--bg-elevated)] flex items-center justify-center text-[var(--brand-indigo)]">
            <FileCode2 className="h-6 w-6" />
          </div>
        </Card>

        <Card className="p-5 flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-[var(--text-muted)] uppercase tracking-wider">
              Active Findings
            </p>
            <h3 className="text-2xl font-bold text-[var(--text-primary)] mt-1">
              {totalFindings}
            </h3>
            <p className="text-xs text-[var(--severity-critical)] mt-1 flex items-center gap-1 font-medium">
              <AlertTriangle className="h-3 w-3" /> {criticalFindings} critical vulnerabilities
            </p>
          </div>
          <div className="h-12 w-12 rounded-app-sm bg-[var(--severity-critical-bg)] flex items-center justify-center text-[var(--severity-critical)]">
            <AlertTriangle className="h-6 w-6" />
          </div>
        </Card>

        <Card className="p-5 flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-[var(--text-muted)] uppercase tracking-wider">
              Quick Wins Ready
            </p>
            <h3 className="text-2xl font-bold text-[var(--text-primary)] mt-1">
              {quickWins.length}
            </h3>
            <p className="text-xs text-[var(--brand-teal)] mt-1 flex items-center gap-1">
              <Zap className="h-3 w-3" /> High impact, low effort
            </p>
          </div>
          <div className="h-12 w-12 rounded-app-sm bg-[var(--brand-glow)] flex items-center justify-center text-[var(--brand-teal)]">
            <Zap className="h-6 w-6" />
          </div>
        </Card>

        <Card className="p-5 flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-[var(--text-muted)] uppercase tracking-wider">
              Estimated Debt
            </p>
            <h3 className="text-2xl font-bold text-[var(--text-primary)] mt-1">
              69.0 hrs
            </h3>
            <p className="text-xs text-[var(--text-muted)] mt-1 flex items-center gap-1">
              <Clock className="h-3 w-3" /> Measured across repos
            </p>
          </div>
          <div className="h-12 w-12 rounded-app-sm bg-[var(--bg-elevated)] flex items-center justify-center text-[var(--text-muted)]">
            <Clock className="h-6 w-6" />
          </div>
        </Card>
      </div>

      {/* Main Two-Column Layout: Projects & Top Quick Wins */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left Column (2 Cols): Project Cards */}
        <div className="lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-[var(--text-primary)] flex items-center gap-2">
              <span>Audited Codebases</span>
              <span className="text-xs font-mono text-[var(--text-muted)] bg-[var(--bg-elevated)] px-2 py-0.5 rounded-full border border-token">
                {mockProjects.length}
              </span>
            </h2>
            <Link to="/app/new" className="text-xs text-[var(--brand-indigo)] hover:underline flex items-center gap-1">
              Scan another <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="space-y-3">
            {mockProjects.map((project) => (
              <Card
                key={project.id}
                glass
                className="p-5 hover:border-[var(--brand-indigo)]/50 transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="flex items-start gap-4">
                  <ScoreRing
                    score={project.healthScore}
                    grade={project.healthGrade}
                    size={72}
                    strokeWidth={6}
                  />

                  <div>
                    <div className="flex items-center gap-2">
                      <Link
                        to={`/app/runs/run-101`}
                        className="font-semibold text-base text-[var(--text-primary)] hover:text-[var(--brand-indigo)] transition-colors"
                      >
                        {project.name}
                      </Link>
                      <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded bg-[var(--bg-elevated)] text-[var(--text-muted)] border border-token">
                        {project.language}
                      </span>
                    </div>

                    <p className="text-xs text-[var(--text-muted)] mt-1 line-clamp-1 max-w-md">
                      {project.description}
                    </p>

                    <div className="flex items-center gap-4 mt-2 text-xs text-[var(--text-dim)]">
                      <span>{project.totalFiles} files</span>
                      <span>•</span>
                      <span>{project.totalLines.toLocaleString()} LOC</span>
                      <span>•</span>
                      <span>{project.debtHours}h tech debt</span>
                    </div>
                  </div>
                </div>

                <div className="flex sm:flex-col items-center sm:items-end justify-between sm:justify-center gap-2 shrink-0">
                  <Link to="/app/runs/run-101">
                    <Button variant="secondary" size="sm" className="w-full text-xs">
                      View Run Results
                      <ArrowUpRight className="h-3.5 w-3.5 ml-1" />
                    </Button>
                  </Link>
                  <Link to={`/app/projects/${project.id}/history`}>
                    <span className="text-[11px] text-[var(--text-muted)] hover:text-[var(--brand-indigo)] cursor-pointer">
                      History ({project.runsCount} runs)
                    </span>
                  </Link>
                </div>
              </Card>
            ))}
          </div>
        </div>

        {/* Right Column (1 Col): Top 5 Quick Wins Panel */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-[var(--text-primary)] flex items-center gap-2">
              <Zap className="h-4 w-4 text-[var(--brand-teal)]" />
              <span>Top 5 Quick Wins</span>
            </h2>
            <SimpleTooltip content="High-impact refactors with minimal effort (1-2 on difficulty scale)">
              <span className="text-xs text-[var(--text-dim)] cursor-help border-b border-dotted">
                What is this?
              </span>
            </SimpleTooltip>
          </div>

          <Card className="p-4 space-y-3 bg-[var(--bg-card)]">
            {quickWins.map((win, idx) => (
              <div
                key={win.id}
                className="p-3 rounded-app-sm bg-[var(--bg-elevated)] border border-subtle hover:border-[var(--brand-indigo)]/40 transition-colors"
              >
                <div className="flex items-center justify-between mb-1.5">
                  <SeverityBadge severity={win.severity} />
                  <span className="text-[10px] font-mono text-[var(--text-dim)]">
                    Win #{idx + 1}
                  </span>
                </div>

                <h4 className="text-sm font-semibold text-[var(--text-primary)] line-clamp-1">
                  {win.title}
                </h4>

                <p className="text-xs text-[var(--text-muted)] mt-1 line-clamp-2">
                  {win.plainEnglishSummary}
                </p>

                <div className="flex items-center justify-between mt-3 pt-2 border-t border-subtle text-[11px]">
                  <span className="font-mono text-[var(--text-dim)]">
                    {win.file}:{win.lineStart}
                  </span>
                  <Link
                    to={`/app/suggestions/${win.id}`}
                    className="text-[var(--brand-indigo)] font-medium hover:underline flex items-center gap-1"
                  >
                    Review Diff <ArrowUpRight className="h-3 w-3" />
                  </Link>
                </div>
              </div>
            ))}
          </Card>
        </div>
      </div>
    </div>
  )
}
