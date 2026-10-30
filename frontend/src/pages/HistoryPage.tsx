import { useParams, Link } from "react-router-dom"
import { History, ArrowLeft, ArrowUpRight, TrendingUp, CheckCircle2 } from "lucide-react"
import { Card } from "@/components/ui/Card"
import { Button } from "@/components/ui/Button"
import { ScoreRing } from "@/components/ui/ScoreRing"
import { mockRuns, mockProjects } from "@/lib/mock-data"

export function HistoryPage() {
  const { id } = useParams()
  const project = mockProjects.find((p) => p.id === id) || mockProjects[0]

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      <div className="flex items-center justify-between">
        <Link
          to="/app"
          className="text-xs text-[var(--text-muted)] hover:text-[var(--text-primary)] flex items-center gap-1 transition-colors"
        >
          <ArrowLeft className="h-4 w-4" /> Back to Dashboard
        </Link>
        <span className="text-xs font-mono text-[var(--text-dim)]">{project.name}</span>
      </div>

      <div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[var(--text-primary)] flex items-center gap-2">
          <History className="h-6 w-6 text-[var(--brand-indigo)]" />
          Code Health Run History
        </h1>
        <p className="text-sm text-[var(--text-muted)] mt-1">
          Historical analysis runs and resolution trends across repository snapshots.
        </p>
      </div>

      <div className="space-y-4">
        {mockRuns.map((run, idx) => (
          <Card key={run.id} glass className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <ScoreRing score={run.healthScore} grade={run.healthGrade} size={64} strokeWidth={6} />
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="font-semibold text-base text-[var(--text-primary)]">
                    Run #{run.id}
                  </h3>
                  {idx === 0 && (
                    <span className="text-[10px] uppercase font-bold px-2 py-0.5 rounded bg-[var(--brand-glow)] text-[var(--brand-indigo)] border border-[var(--brand-indigo)]/30">
                      Latest
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-3 mt-1 text-xs text-[var(--text-muted)]">
                  <span className="font-mono">{run.timestamp}</span>
                  <span>•</span>
                  <span>{run.filesScanned} files</span>
                  <span>•</span>
                  <span>{run.findingsCount.total} findings</span>
                </div>
              </div>
            </div>

            <Link to={`/app/runs/${run.id}`}>
              <Button variant="secondary" size="sm" className="gap-1 text-xs">
                Inspect Run <ArrowUpRight className="h-3.5 w-3.5" />
              </Button>
            </Link>
          </Card>
        ))}
      </div>
    </div>
  )
}
