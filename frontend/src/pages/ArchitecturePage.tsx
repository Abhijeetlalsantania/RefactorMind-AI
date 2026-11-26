import { useState } from "react"
import { Link } from "react-router-dom"
import {
  Cpu,
  Layers,
  ArrowRight,
  ShieldCheck,
  Code2,
  FileSearch,
  Sparkles,
  GitBranch,
  Terminal,
  Printer,
  CheckCircle2,
  Home,
  ChevronDown,
  ChevronUp,
  HelpCircle,
  BookOpen,
  Zap,
  Activity
} from "lucide-react"
import { Card } from "@/components/ui/Card"
import { Button } from "@/components/ui/Button"
import { Badge } from "@/components/ui/Badge"

interface PipelineStage {
  id: number
  title: string
  subtitle: string
  icon: any
  tech: string
  details: string[]
  vivaNote: string
}

const PIPELINE_STAGES: PipelineStage[] = [
  {
    id: 1,
    title: "1. Intake & Security Gate",
    subtitle: "Sanitization & Bounded Extraction",
    icon: ShieldCheck,
    tech: "zipfile, git shallow clone (depth=1), os.path",
    details: [
      "Path traversal guard: blocks '../' escapes and directory traversal exploits",
      "Automatic exclusions: skips node_modules, .git, venv, binaries, and minified bundles",
      "Deterministic snapshot SHA-256 fingerprinting for tamper-proof history",
      "Zero shell execution from client: incoming requests are strictly parsed data",
    ],
    vivaNote: "Guarantees untrusted zip archives or git repositories cannot escape the sandbox or overwrite server files.",
  },
  {
    id: 2,
    title: "2. AST & Metric Engine",
    subtitle: "Static Abstract Syntax Analysis",
    icon: Code2,
    tech: "Python ast visitor, JS regex/ast, McCabe cyclomatic",
    details: [
      "Generates AST trees without executing the target code (100% static analysis)",
      "Cyclomatic complexity formula: M = E - N + 2P (McCabe 1976)",
      "Token-window duplicate code detector using Rabin-Karp rolling hashes",
      "Module coupling dependency graph builder detecting circular references",
    ],
    vivaNote: "Language parsers run in isolated process boundaries without executing user-submitted scripts.",
  },
  {
    id: 3,
    title: "3. Twelve Planted Smell Detectors",
    subtitle: "Measured vs. Heuristic Classification",
    icon: FileSearch,
    tech: "Rule registry, configurable threshold engine",
    details: [
      "Deterministic 100% recall on GLA University planted benchmarks",
      "Measured rules: Long Method, Deep Nesting, Duplicate Code, Magic Number, Dead Code",
      "Heuristic rules: God Class, Excessive Coupling",
      "Security rules: Broad Except suppression, Hardcoded Secret entropy matching",
    ],
    vivaNote: "Each finding is transparently labeled as 'Measured' (metric) or 'Heuristic' so developers know which are mathematical facts.",
  },
  {
    id: 4,
    title: "4. AI Explainability & Diff Engine",
    subtitle: "Prompt Isolation & Unified Diffs",
    icon: Sparkles,
    tech: "Google Gemini 2.5 API / Offline Demo Provider",
    details: [
      "Prompt injection containment using boundary delimiters: <<<UNTRUSTED_CODE_DATA_START>>>",
      "Mandatory secret redaction masking passwords and API tokens prior to transmission",
      "JSON schema validation enforcing strict AIProposal structure",
      "Patch scope validator ensuring diffs only modify the target file boundary",
    ],
    vivaNote: "Swappable architecture: fully functions offline via deterministic templates when internet or API keys are unavailable.",
  },
  {
    id: 5,
    title: "5. Sandboxed Validation Harness",
    subtitle: "Truthful Execution Sandbox",
    icon: Terminal,
    tech: "py_compile, node --check, pytest in isolated temp workspace",
    details: [
      "Syntax verification via python -m py_compile and node --check with 10s process timeout",
      "Zero arbitrary shell commands allowed from the web browser",
      "Truthfulness rule: codebases without test suites report 'Validation limited', never 'Passed'",
      "Atomic backup snapshots created prior to any file write, enabling 1-click Undo",
    ],
    vivaNote: "Truthfulness is a non-negotiable rule: RefactorMind never fabricates test results or success states.",
  },
  {
    id: 6,
    title: "6. Audit Log & Executive Reporting",
    subtitle: "Decision Trail & Export Engine",
    icon: Printer,
    tech: "SQLite, SQLAlchemy, ReportLab HTML print-to-PDF, CSV exporter",
    details: [
      "Normalized Code Health Score: 0-100 scale with A-F grading",
      "Estimated Technical Debt calculation in developer hours",
      "Tamper-evident audit trail recording developer ACCEPT, REJECT, and UNDO decisions",
      "Printable HTML report with landscape PDF styling and CSV raw export",
    ],
    vivaNote: "Provides the academic evaluation board with complete verification evidence and reproducible metric deltas.",
  },
]

const VIVA_QUESTIONS = [
  {
    q: "Why is RefactorMind 'Review-First' instead of auto-applying refactors?",
    a: "Automated refactoring tools that silently modify code introduce subtle logic bugs, break runtime expectations, and erode developer trust. RefactorMind guarantees that no file is ever modified without explicit user approval, creates an immutable backup snapshot before writing, and guarantees that 1-click Undo always works.",
  },
  {
    q: "How does RefactorMind detect duplicate code without high CPU overhead?",
    a: "We tokenize source files (ignoring comments and whitespace) and slide a token window (default 6 tokens) using the Rabin-Karp rolling hash algorithm. Identical hash matches across different files or functions identify duplicated blocks in O(N) linear time.",
  },
  {
    q: "How does the Truthfulness Rule prevent hallucinated validation passes?",
    a: "Standard LLM tools often tell users 'All tests passed!' even when no tests exist. RefactorMind inspects the repository for real test suites (e.g. pytest, vitest). If no tests exist, the system outputs status 'limited' with the message 'Validation limited: no test suite configured' — never fabricating false test passes.",
  },
  {
    q: "How are prompt injection attacks and secret leaks prevented?",
    a: "Before passing code to any AI provider, our Secret Redaction engine scans the text with high-entropy regex patterns to replace passwords, API keys, and tokens with [REDACTED_SECRET]. Untrusted source text is enclosed in strict boundary tokens with system prompts commanding the model to treat the text strictly as untrusted source code data.",
  },
]

export function ArchitecturePage() {
  const [activeStage, setActiveStage] = useState<number>(1)
  const [expandedViva, setExpandedViva] = useState<number | null>(0)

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

      {/* Interactive Animated Pipeline Diagram */}
      <Card glass className="p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-sm font-semibold uppercase tracking-wider text-[var(--text-dim)] font-mono flex items-center gap-2">
            <Zap className="h-4 w-4 text-[var(--brand-indigo)]" />
            Interactive 6-Stage Execution Pipeline (Click stage to inspect)
          </h3>
          <span className="text-xs text-[var(--brand-teal)] font-mono font-semibold">
            Stage {activeStage} of 6 Selected
          </span>
        </div>

        {/* Pipeline Nodes Flow */}
        <div className="grid grid-cols-2 md:grid-cols-6 gap-2 text-center">
          {PIPELINE_STAGES.map((stg) => {
            const Icon = stg.icon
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
                    {stg.title.split(". ")[1]}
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
        {(() => {
          const current = PIPELINE_STAGES.find((s) => s.id === activeStage)!
          const Icon = current.icon

          return (
            <div className="mt-6 p-5 rounded-app bg-[var(--bg-elevated)] border border-token space-y-4 animate-in fade-in-50">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-token pb-3">
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-full bg-[var(--brand-glow)] text-[var(--brand-indigo)] flex items-center justify-center">
                    <Icon className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-[var(--text-primary)]">
                      {current.title}
                    </h3>
                    <p className="text-xs text-[var(--brand-teal)] font-mono">
                      Underlying Tech: {current.tech}
                    </p>
                  </div>
                </div>
                <Badge variant="brand" className="font-mono text-xs">
                  Stage {current.id} Architectural Blueprint
                </Badge>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <h4 className="text-xs font-bold uppercase tracking-wider text-[var(--text-dim)] mb-2">
                    Implementation Specifications
                  </h4>
                  <ul className="space-y-1.5 text-xs text-[var(--text-muted)]">
                    {current.details.map((d, i) => (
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
                    "{current.vivaNote}"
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
              Anticipated examiner questions and rigorous technical defenses for Group 194.
            </p>
          </div>
        </div>

        <div className="space-y-2">
          {VIVA_QUESTIONS.map((item, idx) => {
            const isExpanded = expandedViva === idx

            return (
              <div
                key={idx}
                className="rounded-app-sm border border-token bg-[var(--bg-elevated)] overflow-hidden transition-all"
              >
                <button
                  onClick={() => setExpandedViva(isExpanded ? null : idx)}
                  className="w-full p-3.5 text-left flex items-center justify-between text-xs font-bold text-[var(--text-primary)] hover:bg-[var(--bg-surface)] transition-colors cursor-pointer"
                >
                  <span className="flex items-center gap-2">
                    <HelpCircle className="h-4 w-4 text-[var(--brand-indigo)] shrink-0" />
                    {item.q}
                  </span>
                  {isExpanded ? (
                    <ChevronUp className="h-4 w-4 text-[var(--text-dim)] shrink-0" />
                  ) : (
                    <ChevronDown className="h-4 w-4 text-[var(--text-dim)] shrink-0" />
                  )}
                </button>

                {isExpanded && (
                  <div className="p-3.5 pt-0 text-xs text-[var(--text-muted)] leading-relaxed border-t border-subtle bg-[var(--bg-surface)]">
                    {item.a}
                  </div>
                )}
              </div>
            )
          })}
        </div>
      </Card>

      {/* Academic Theoretical Foundations */}
      <Card glass className="p-6 space-y-3">
        <h3 className="text-sm font-bold uppercase tracking-wider text-[var(--text-dim)] font-mono">
          Theoretical & Literature Foundations
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 text-xs">
          <div className="p-3 rounded-app-sm bg-[var(--bg-elevated)] border border-token">
            <span className="font-bold text-[var(--brand-indigo)]">Thomas McCabe (1976)</span>
            <p className="text-[11px] text-[var(--text-muted)] mt-1">
              "A Complexity Measure" — Formalized cyclomatic path counting via directed control graphs.
            </p>
          </div>
          <div className="p-3 rounded-app-sm bg-[var(--bg-elevated)] border border-token">
            <span className="font-bold text-[var(--brand-indigo)]">Martin Fowler (1999)</span>
            <p className="text-[11px] text-[var(--text-muted)] mt-1">
              "Refactoring: Improving the Design of Existing Code" — Cataloged code smells and extract-method patterns.
            </p>
          </div>
          <div className="p-3 rounded-app-sm bg-[var(--bg-elevated)] border border-token">
            <span className="font-bold text-[var(--brand-indigo)]">Robert C. Martin (2002)</span>
            <p className="text-[11px] text-[var(--text-muted)] mt-1">
              "Agile Software Development: Principles, Patterns, and Practices" — Formulated SOLID principles.
            </p>
          </div>
          <div className="p-3 rounded-app-sm bg-[var(--bg-elevated)] border border-token">
            <span className="font-bold text-[var(--brand-indigo)]">G. Ann Campbell (2017)</span>
            <p className="text-[11px] text-[var(--text-muted)] mt-1">
              "Cognitive Complexity" — Developed nesting penalties to reflect human mental reading effort.
            </p>
          </div>
        </div>
      </Card>
    </div>
  )
}
