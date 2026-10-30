import { useState } from "react"
import { Link } from "react-router-dom"
import {
  FileCode2,
  CheckCircle2,
  Filter,
  Download,
  Printer,
  Sparkles,
  Info,
  ChevronDown,
  ChevronUp,
  ArrowUpRight,
  ShieldAlert,
  Terminal,
  Activity,
  Layers,
  Code
} from "lucide-react"
import Editor from "@monaco-editor/react"
import { Card } from "@/components/ui/Card"
import { Button } from "@/components/ui/Button"
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/Tabs"
import { ScoreRing } from "@/components/ui/ScoreRing"
import { SeverityBadge } from "@/components/ui/SeverityBadge"
import { SimpleTooltip } from "@/components/ui/Tooltip"
import { mockFindings, mockRuns, mockProjects, type Severity, type Finding } from "@/lib/mock-data"
import { useTheme } from "@/hooks/useTheme"

export function ResultsPage() {
  const { theme } = useTheme()
  const run = mockRuns[0]
  const project = mockProjects[0]

  const [selectedSeverity, setSelectedSeverity] = useState<string>("all")
  const [expandedFindingId, setExpandedFindingId] = useState<string | null>("find-1")
  const [activeTab, setActiveTab] = useState<string>("findings")
  const [selectedFindingForCode, setSelectedFindingForCode] = useState<Finding>(mockFindings[0])

  const filteredFindings = mockFindings.filter((f) => {
    if (selectedSeverity !== "all" && f.severity !== selectedSeverity) return false
    return true
  })

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Run Header with Score Ring */}
      <Card glass className="p-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="flex items-start sm:items-center gap-5">
            <ScoreRing
              score={run.healthScore}
              grade={run.healthGrade}
              size={96}
              strokeWidth={8}
            />

            <div>
              <div className="flex items-center gap-2.5 flex-wrap">
                <h1 className="text-2xl font-bold text-[var(--text-primary)]">
                  {project.name}
                </h1>
                <span className="text-xs font-mono uppercase px-2 py-0.5 rounded bg-[var(--bg-elevated)] text-[var(--brand-indigo)] border border-token">
                  Run #{run.id}
                </span>
                <span className="text-xs font-mono text-[var(--text-dim)]">
                  Hash: {run.snapshotHash}
                </span>
              </div>

              <p className="text-xs text-[var(--text-muted)] mt-1 max-w-2xl">
                Deterministic AST static scan complete in {run.durationMs}ms. 12 detectors executed.
              </p>

              {/* Status summary pill line */}
              <div className="flex items-center gap-3 mt-3 text-xs text-[var(--text-muted)] flex-wrap">
                <span>{run.filesScanned} files scanned</span>
                <span>•</span>
                <span>{project.totalLines.toLocaleString()} LOC</span>
                <span>•</span>
                <span className="text-[var(--severity-critical)] font-medium">
                  {run.findingsCount.critical} Critical
                </span>
                <span>•</span>
                <span className="text-[var(--severity-high)] font-medium">
                  {run.findingsCount.high} High
                </span>
                <span>•</span>
                <span className="text-[var(--severity-medium)] font-medium">
                  {run.findingsCount.medium} Med
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3 self-end lg:self-center">
            <Link to={`/app/suggestions/find-1`}>
              <Button variant="default" size="sm" className="gap-2">
                <Sparkles className="h-4 w-4" />
                Review AI Diff Proposals
              </Button>
            </Link>
          </div>
        </div>
      </Card>

      {/* Primary Content Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-token pb-3">
          <TabsList className="h-10">
            <TabsTrigger value="findings" className="gap-2">
              <FileCode2 className="h-4 w-4" />
              <span>Findings ({filteredFindings.length})</span>
            </TabsTrigger>
            <TabsTrigger value="insights" className="gap-2">
              <Activity className="h-4 w-4" />
              <span>Visual Insights</span>
            </TabsTrigger>
            <TabsTrigger value="report" className="gap-2">
              <Printer className="h-4 w-4" />
              <span>Export Report</span>
            </TabsTrigger>
          </TabsList>

          {/* Filter Bar (for Findings Tab) */}
          {activeTab === "findings" && (
            <div className="flex items-center gap-2">
              <Filter className="h-3.5 w-3.5 text-[var(--text-muted)]" />
              <span className="text-xs text-[var(--text-muted)]">Severity:</span>
              <select
                value={selectedSeverity}
                onChange={(e) => setSelectedSeverity(e.target.value)}
                className="h-8 text-xs rounded-app-sm bg-[var(--bg-elevated)] border border-token text-[var(--text-primary)] px-2 focus:outline-none"
              >
                <option value="all">All Severities</option>
                <option value="critical">Critical</option>
                <option value="high">High</option>
                <option value="medium">Medium</option>
                <option value="low">Low</option>
              </select>
            </div>
          )}
        </div>

        {/* TAB 1: Findings List + Code Viewer */}
        <TabsContent value="findings" className="mt-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Left side: Findings List (7 cols) */}
            <div className="lg:col-span-7 space-y-3">
              {filteredFindings.map((finding) => {
                const isExpanded = expandedFindingId === finding.id

                return (
                  <Card
                    key={finding.id}
                    className={`p-4 transition-all border-token ${
                      isExpanded
                        ? "bg-[var(--bg-elevated)]/40 border-[var(--brand-indigo)]/50"
                        : "bg-[var(--bg-surface)] hover:border-token"
                    }`}
                  >
                    {/* Header Row */}
                    <div
                      className="flex items-start justify-between gap-3 cursor-pointer select-none"
                      onClick={() => {
                        setExpandedFindingId(isExpanded ? null : finding.id)
                        setSelectedFindingForCode(finding)
                      }}
                    >
                      <div className="flex items-start gap-3">
                        <SeverityBadge severity={finding.severity} />
                        <div>
                          <div className="flex items-center gap-2">
                            <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                              {finding.title}
                            </h3>
                          </div>
                          <div className="flex items-center gap-3 mt-1 text-xs text-[var(--text-dim)] font-mono">
                            <span>
                              {finding.file}:{finding.lineStart}-{finding.lineEnd}
                            </span>
                            <span>•</span>
                            <span className="capitalize text-[var(--brand-teal)]">
                              {finding.confidence} Evidence
                            </span>
                            {finding.isQuickWin && (
                              <span className="text-[var(--brand-indigo)] font-bold">
                                ★ Quick Win
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      <button className="text-[var(--text-muted)] hover:text-[var(--text-primary)] p-1">
                        {isExpanded ? (
                          <ChevronUp className="h-4 w-4" />
                        ) : (
                          <ChevronDown className="h-4 w-4" />
                        )}
                      </button>
                    </div>

                    {/* Expanded Detail Panel */}
                    {isExpanded && (
                      <div className="mt-4 pt-4 border-t border-subtle space-y-3 text-xs">
                        {/* Plain English Translation */}
                        <div className="p-3 rounded-app-sm bg-[var(--bg-surface)] border border-token">
                          <p className="font-semibold text-[var(--text-primary)] flex items-center gap-1.5 mb-1">
                            <Sparkles className="h-3.5 w-3.5 text-[var(--brand-indigo)]" />
                            Plain English Summary:
                          </p>
                          <p className="text-[var(--text-muted)] leading-relaxed">
                            {finding.plainEnglishSummary}
                          </p>
                        </div>

                        {/* Real-Life Analogy */}
                        <div className="p-3 rounded-app-sm bg-[var(--bg-surface)] border border-token">
                          <p className="font-semibold text-[var(--text-primary)] flex items-center gap-1.5 mb-1">
                            <Info className="h-3.5 w-3.5 text-[var(--brand-teal)]" />
                            Real-Life Analogy:
                          </p>
                          <p className="text-[var(--text-muted)] italic leading-relaxed">
                            "{finding.analogousExplanation}"
                          </p>
                        </div>

                        {/* Measured Technical Evidence */}
                        <div className="space-y-1">
                          <p className="font-semibold text-[var(--text-dim)] uppercase tracking-wider font-mono text-[10px]">
                            Technical Evidence & Rule ID: {finding.ruleId}
                          </p>
                          <p className="text-[var(--text-muted)] font-mono text-[11px] bg-[var(--bg-app)] p-2 rounded border border-token">
                            {finding.evidence}
                          </p>
                        </div>

                        {/* Action buttons */}
                        <div className="flex items-center justify-between pt-2">
                          <Button
                            variant="secondary"
                            size="sm"
                            onClick={() => setSelectedFindingForCode(finding)}
                            className="text-xs"
                          >
                            <Code className="h-3.5 w-3.5 mr-1" />
                            Inspect in Editor
                          </Button>

                          <Link to={`/app/suggestions/${finding.id}`}>
                            <Button variant="default" size="sm" className="text-xs">
                              Review Refactor Diff
                              <ArrowUpRight className="h-3.5 w-3.5 ml-1" />
                            </Button>
                          </Link>
                        </div>
                      </div>
                    )}
                  </Card>
                )
              })}
            </div>

            {/* Right side: Monaco Code Viewer (5 cols) */}
            <div className="lg:col-span-5">
              <Card className="p-0 overflow-hidden sticky top-24 border-token shadow-soft">
                <div className="h-10 bg-[var(--bg-surface)] px-4 border-b border-token flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <FileCode2 className="h-4 w-4 text-[var(--brand-indigo)]" />
                    <span className="text-xs font-mono font-semibold text-[var(--text-primary)]">
                      {selectedFindingForCode.file}
                    </span>
                  </div>
                  <span className="text-[10px] font-mono text-[var(--text-dim)]">
                    Lines {selectedFindingForCode.lineStart}-{selectedFindingForCode.lineEnd}
                  </span>
                </div>

                <div className="h-96">
                  <Editor
                    height="100%"
                    language="python"
                    theme={theme === "dark" ? "vs-dark" : "light"}
                    value={selectedFindingForCode.codeSnippet}
                    options={{
                      readOnly: true,
                      minimap: { enabled: false },
                      fontSize: 12,
                      lineNumbers: "on",
                      scrollBeyondLastLine: false,
                      wordWrap: "on",
                    }}
                  />
                </div>

                <div className="p-3 bg-[var(--bg-elevated)] border-t border-token text-[11px] text-[var(--text-muted)] flex items-center justify-between">
                  <span>Targeted AST excerpt</span>
                  <Link
                    to={`/app/suggestions/${selectedFindingForCode.id}`}
                    className="text-[var(--brand-indigo)] font-semibold hover:underline"
                  >
                    Open Full Diff →
                  </Link>
                </div>
              </Card>
            </div>
          </div>
        </TabsContent>

        {/* TAB 2: Visual Insights */}
        <TabsContent value="insights" className="mt-6 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Card className="p-6">
              <h3 className="text-base font-semibold text-[var(--text-primary)] mb-4 flex items-center gap-2">
                <Layers className="h-4 w-4 text-[var(--brand-indigo)]" />
                Findings by Severity Distribution
              </h3>
              <div className="space-y-3">
                {[
                  { label: "Critical", count: 2, color: "var(--severity-critical)", pct: "16%" },
                  { label: "High", count: 4, color: "var(--severity-high)", pct: "33%" },
                  { label: "Medium", count: 4, color: "var(--severity-medium)", pct: "33%" },
                  { label: "Low", count: 2, color: "var(--severity-low)", pct: "18%" },
                ].map((item) => (
                  <div key={item.label} className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="text-[var(--text-primary)] font-medium">{item.label}</span>
                      <span className="text-[var(--text-dim)] font-mono">{item.count} ({item.pct})</span>
                    </div>
                    <div className="w-full bg-[var(--bg-elevated)] h-2 rounded-full overflow-hidden">
                      <div
                        className="h-full rounded-full"
                        style={{ width: item.pct, backgroundColor: item.color }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </Card>

            <Card className="p-6">
              <h3 className="text-base font-semibold text-[var(--text-primary)] mb-4 flex items-center gap-2">
                <Activity className="h-4 w-4 text-[var(--brand-teal)]" />
                Health Score Mathematical Model
              </h3>
              <div className="space-y-3 text-xs text-[var(--text-muted)]">
                <p>
                  Health Score is calculated via deterministic weighted penalties per finding normalised per 1,000 LOC:
                </p>
                <div className="p-3 rounded bg-[var(--bg-elevated)] font-mono text-[11px] text-[var(--text-primary)] border border-token">
                  Score = 100 - min(100, Σ(Weight × Count) × (1000 / LOC))
                </div>
                <ul className="list-disc list-inside space-y-1 text-[11px] text-[var(--text-dim)]">
                  <li>Critical = 8 pts penalty</li>
                  <li>High = 5 pts penalty</li>
                  <li>Medium = 3 pts penalty</li>
                  <li>Low = 1 pt penalty</li>
                </ul>
                <p className="text-[10px] text-[var(--text-dim)] italic border-t border-subtle pt-2">
                  "An indicator, not an absolute measure of software engineering quality."
                </p>
              </div>
            </Card>
          </div>
        </TabsContent>

        {/* TAB 3: Report Preview */}
        <TabsContent value="report" className="mt-6">
          <Card className="p-8 max-w-3xl mx-auto space-y-6 bg-[var(--bg-surface)]">
            <div className="flex items-center justify-between border-b border-token pb-4">
              <div>
                <h2 className="text-xl font-bold text-[var(--text-primary)]">
                  Audit Report: {project.name}
                </h2>
                <p className="text-xs text-[var(--text-muted)]">
                  RefactorMind Autonomous Code Health Evaluation
                </p>
              </div>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" onClick={() => window.print()}>
                  <Printer className="h-3.5 w-3.5 mr-1" /> Print PDF
                </Button>
                <Button variant="secondary" size="sm">
                  <Download className="h-3.5 w-3.5 mr-1" /> JSON
                </Button>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-4 p-4 rounded bg-[var(--bg-elevated)] text-xs">
              <div>
                <span className="text-[var(--text-dim)]">Score:</span>
                <p className="font-bold text-base text-[var(--text-primary)]">54 / 100 (Grade D)</p>
              </div>
              <div>
                <span className="text-[var(--text-dim)]">Estimated Debt:</span>
                <p className="font-bold text-base text-[var(--text-primary)]">38.5 Hours</p>
              </div>
              <div>
                <span className="text-[var(--text-dim)]">Status:</span>
                <p className="font-bold text-base text-[var(--severity-critical)]">Needs Review</p>
              </div>
            </div>

            <div className="space-y-3">
              <h4 className="text-sm font-semibold text-[var(--text-primary)]">
                Executive Remediation Plan
              </h4>
              <p className="text-xs text-[var(--text-muted)] leading-relaxed">
                Prioritize removing hardcoded database secrets in database.py immediately. Subsequently apply automated Quick Wins to decompose ShopManager order loops into tested sub-methods.
              </p>
            </div>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}
