import { useState, useEffect } from "react"
import { Link } from "react-router-dom"
import {
  Cpu,
  ShieldCheck,
  Code2,
  FileSearch,
  Sparkles,
  Terminal,
  Printer,
  CheckCircle2,
  Home,
  ChevronDown,
  ChevronUp,
  HelpCircle,
  BookOpen,
  Zap,
  Loader2,
  AlertTriangle
} from "lucide-react"
import { Card } from "@/components/ui/Card"
import { Button } from "@/components/ui/Button"
import { Badge } from "@/components/ui/Badge"
import { apiClient, type PipelineStageDoc, type VivaQuestion } from "@/lib/api-client"

const ICON_MAP: Record<string, any> = {
  ShieldCheck,
  Code2,
  FileSearch,
  Sparkles,
  Terminal,
  Printer,
}

export function ArchitecturePage() {
  const [stages, setStages] = useState<PipelineStageDoc[]>([])
  const [vivaQuestions, setVivaQuestions] = useState<VivaQuestion[]>([])
  const [activeStage, setActiveStage] = useState<number>(1)
  const [expandedViva, setExpandedViva] = useState<number | null>(0)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let isMounted = true
    async function loadArchitecture() {
      setIsLoading(true)
      try {
        const spec = await apiClient.getArchitectureSpec()
        if (!isMounted) return
        setStages(spec.stages)
        setVivaQuestions(spec.viva_questions)
        if (spec.stages.length > 0) setActiveStage(spec.stages[0].id)
      } catch (err: any) {
        if (isMounted) setError(err.message || "Failed to load architecture spec from SQLite.")
      } finally {
        if (isMounted) setIsLoading(false)
      }
    }
    loadArchitecture()
    return () => {
      isMounted = false
    }
  }, [])

  if (isLoading) {
    return (
      <div className="py-24 text-center space-y-3 max-w-md mx-auto">
        <Loader2 className="h-8 w-8 animate-spin text-[var(--brand-indigo)] mx-auto" />
        <p className="text-xs text-[var(--text-muted)] font-mono">Loading architecture blueprint from SQLite...</p>
      </div>
    )
  }

  if (error) {
    return (
      <div className="py-24 text-center space-y-3 max-w-md mx-auto">
        <AlertTriangle className="h-10 w-10 text-[var(--severity-critical)] mx-auto" />
        <p className="text-sm font-semibold text-[var(--text-primary)]">{error}</p>
      </div>
    )
  }

  const currentStage = stages.find((s) => s.id === activeStage) || stages[0]

  return (
    <div className="space-y-8 max-w-6xl mx-auto py-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-token pb-4">
        <div>
          <span className="text-xs font-mono uppercase tracking-widest text-[var(--brand-teal)] font-bold">
            Academic Viva & Evaluation Spec • Group 194
          </span>
          <h1 className="text-3xl font-bold tracking-tight text-[var(--text-primary)] mt-1 flex items-center gap-2">
            <Cpu className="h-7 w-7 text-[var(--brand-indigo)]" />
            System Architecture & Pipeline Blueprint
          </h1>
          <p className="text-sm text-[var(--text-muted)] mt-1">
            End-to-end architectural map of RefactorMind AI: from AST intake to truthful sandboxed verification.
          </p>
        </div>

        <Link to="/app">
          <Button variant="secondary" size="sm" className="gap-2">
            <Home className="h-4 w-4" /> Go to Dashboard
          </Button>
        </Link>
      </div>

      {/* Interactive Pipeline Diagram */}
      <Card glass className="p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-sm font-semibold uppercase tracking-wider text-[var(--text-dim)] font-mono flex items-center gap-2">
            <Zap className="h-4 w-4 text-[var(--brand-indigo)]" />
            Interactive {stages.length}-Stage Execution Pipeline (Click stage to inspect)
          </h3>
          <span className="text-xs text-[var(--brand-teal)] font-mono font-semibold">
            Stage {activeStage} of {stages.length} Selected
          </span>
        </div>

        {/* Pipeline Nodes Flow */}
        <div className="grid grid-cols-2 md:grid-cols-6 gap-2 text-center">
          {stages.map((stg) => {
            const Icon = ICON_MAP[stg.icon_name] || Cpu
            const isActive = activeStage === stg.id

            return (
              <div
                key={stg.id}
                onClick={() => setActiveStage(stg.id)}
                className={`p-3 rounded-app-sm border transition-all cursor-pointer flex flex-col items-center justify-between gap-2 ${
                  isActive
                    ? "bg-[var(--brand-glow)] border-[var(--brand-indigo)] shadow-soft scale-102"
                    : "bg-[var(--bg-elevated)] border-token hover:border-[var(--brand-indigo)]/40"
                }`}
              >
                <div
                  className={`h-9 w-9 rounded-full flex items-center justify-center ${
                    isActive
                      ? "bg-[var(--brand-indigo)] text-white shadow-soft"
                      : "bg-[var(--bg-surface)] text-[var(--text-muted)]"
                  }`}
                >
                  <Icon className="h-4 w-4" />
                </div>
                <div>
                  <h4 className="text-xs font-bold text-[var(--text-primary)]">
                    {stg.title.split(". ")[1] || stg.title}
                  </h4>
                  <span className="text-[10px] text-[var(--text-dim)] font-mono line-clamp-1">
                    {stg.subtitle}
                  </span>
                </div>
                <span
                  className={`text-[9px] font-mono px-1.5 py-0.5 rounded-full ${
                    isActive
                      ? "bg-[var(--brand-indigo)] text-white font-bold"
                      : "bg-[var(--bg-surface)] text-[var(--text-dim)]"
                  }`}
                >
                  Step {stg.id}
                </span>
              </div>
            )
          })}
        </div>

        {/* Active Stage Inspector Box */}
        {currentStage && (() => {
          const Icon = ICON_MAP[currentStage.icon_name] || Cpu
          return (
            <div className="mt-6 p-5 rounded-app bg-[var(--bg-elevated)] border border-token space-y-4 animate-in fade-in-50">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-token pb-3">
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-full bg-[var(--brand-glow)] text-[var(--brand-indigo)] flex items-center justify-center">
                    <Icon className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-[var(--text-primary)]">
                      {currentStage.title}
                    </h3>
                    <p className="text-xs text-[var(--brand-teal)] font-mono">
                      Underlying Tech: {currentStage.tech}
                    </p>
                  </div>
                </div>
                <Badge variant="brand" className="font-mono text-xs">
                  Stage {currentStage.id} Architectural Blueprint
                </Badge>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <h4 className="text-xs font-bold uppercase tracking-wider text-[var(--text-dim)] mb-2">
                    Implementation Specifications
                  </h4>
                  <ul className="space-y-1.5 text-xs text-[var(--text-muted)]">
                    {currentStage.details.map((d, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <CheckCircle2 className="h-3.5 w-3.5 text-[var(--semantic-success)] shrink-0 mt-0.5" />
                        <span>{d}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="p-3.5 rounded-app-sm bg-[var(--bg-surface)] border border-token space-y-1.5">
                  <span className="text-xs font-bold text-[var(--brand-indigo)] uppercase tracking-wider flex items-center gap-1.5">
                    <Sparkles className="h-3.5 w-3.5" />
                    Examiner / Viva Defense Note
                  </span>
                  <p className="text-xs text-[var(--text-primary)] leading-relaxed italic">
                    "{currentStage.viva_note}"
                  </p>
                </div>
              </div>
            </div>
          )
        })()}
      </Card>

      {/* Viva Defense FAQ Accordion */}
      <Card className="p-6 space-y-4">
        <div className="flex items-center gap-2 border-b border-token pb-3">
          <BookOpen className="h-5 w-5 text-[var(--brand-indigo)]" />
          <div>
            <h3 className="text-base font-bold text-[var(--text-primary)]">
              Academic Viva Defense Q&A Preparation
            </h3>
            <p className="text-xs text-[var(--text-muted)]">
              Anticipated examiner questions and rigorous technical defenses stored in SQLite.
            </p>
          </div>
        </div>

        <div className="space-y-2">
          {vivaQuestions.map((item, idx) => {
            const isExpanded = expandedViva === idx

            return (
              <div
                key={item.id}
                className="rounded-app-sm border border-token bg-[var(--bg-elevated)] overflow-hidden transition-all"
              >
                <button
                  onClick={() => setExpandedViva(isExpanded ? null : idx)}
                  className="w-full p-3.5 text-left flex items-center justify-between text-xs font-bold text-[var(--text-primary)] hover:bg-[var(--bg-surface)] transition-colors cursor-pointer"
                >
                  <span className="flex items-center gap-2">
                    <HelpCircle className="h-4 w-4 text-[var(--brand-indigo)] shrink-0" />
                    {item.question}
                  </span>
                  {isExpanded ? (
                    <ChevronUp className="h-4 w-4 text-[var(--text-dim)] shrink-0" />
                  ) : (
                    <ChevronDown className="h-4 w-4 text-[var(--text-dim)] shrink-0" />
                  )}
                </button>

                {isExpanded && (
                  <div className="p-3.5 pt-0 text-xs text-[var(--text-muted)] leading-relaxed border-t border-subtle bg-[var(--bg-surface)]">
                    {item.answer}
                  </div>
                )}
              </div>
            )
          })}
        </div>
      </Card>
    </div>
  )
}
