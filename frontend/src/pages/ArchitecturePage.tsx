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
  Home
} from "lucide-react"
import { Card } from "@/components/ui/Card"
import { Button } from "@/components/ui/Button"

export function ArchitecturePage() {
  const architecturalModules = [
    {
      name: "1. Intake & Security Layer",
      icon: ShieldCheck,
      details: [
        "Zip extraction & GitHub shallow clone (depth=1)",
        "Path traversal guard (prevents ../ escapes)",
        "Automatic exclusion of node_modules, .git, venv, binaries",
        "Deterministic SHA-256 snapshot hashing manifest"
      ]
    },
    {
      name: "2. AST & Metric Engine",
      icon: Code2,
      details: [
        "Python native AST visitor and JavaScript Tree-Sitter parsing",
        "Cyclomatic complexity (McCabe's formula)",
        "Token-window duplicate code detection (Rabin-Karp hashing)",
        "Import coupling graph builder and lines-of-code calculation"
      ]
    },
    {
      name: "3. Twelve Anti-Pattern Detectors",
      icon: FileSearch,
      details: [
        "LONG_METHOD, DEEP_NESTING, DUPLICATE_CODE, GOD_CLASS",
        "COMPLEX_CONDITIONAL, MAGIC_NUMBER, EXCESSIVE_COUPLING, DEAD_CODE",
        "LONG_PARAMETER_LIST, BROAD_EXCEPT, GLOBAL_STATE, HARDCODED_SECRET",
        "Strict categorization: 'Measured' (metric) vs 'Heuristic' (interpretation)"
      ]
    },
    {
      name: "4. AI Explainability & Diff Engine",
      icon: Sparkles,
      details: [
        "Swappable provider: Google Gemini API or Offline Demo Provider",
        "Strict JSON response schema validation & secret redaction",
        "Unified-diff generation restricted strictly to target file boundary",
        "Beginner Mode: analogies and plain-English translations"
      ]
    },
    {
      name: "5. Sandbox Validation Harness",
      icon: Terminal,
      details: [
        "Zero arbitrary shell execution from web clients",
        "Sandboxed temp directory with timeout and CPU limits",
        "Automated python -m py_compile / node --check verification",
        "Honest labeling: 'Validation limited' if no test suites exist"
      ]
    },
    {
      name: "6. Audit & Executive Reporting",
      icon: Printer,
      details: [
        "Normalized 0-100 Code Health Score with A-F grading",
        "Estimated technical debt hours calculation",
        "Tamper-evident audit trail of all developer decisions",
        "Print-to-PDF, JSON, and CSV export capabilities"
      ]
    }
  ]

  return (
    <div className="space-y-8 max-w-6xl mx-auto py-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-token pb-4">
        <div>
          <span className="text-xs font-mono uppercase tracking-widest text-[var(--brand-teal)] font-bold">
            Academic Viva & Evaluation Spec
          </span>
          <h1 className="text-3xl font-bold tracking-tight text-[var(--text-primary)] mt-1 flex items-center gap-2">
            <Cpu className="h-7 w-7 text-[var(--brand-indigo)]" />
            System Architecture & Pipeline Map
          </h1>
          <p className="text-sm text-[var(--text-muted)] mt-1">
            Complete architectural blueprint of the RefactorMind AI review-first pipeline.
          </p>
        </div>

        <Link to="/app">
          <Button variant="secondary" size="sm" className="gap-2">
            <Home className="h-4 w-4" /> Go to Dashboard
          </Button>
        </Link>
      </div>

      {/* Visual Pipeline Flow */}
      <Card glass className="p-6">
        <h3 className="text-sm font-semibold uppercase tracking-wider text-[var(--text-dim)] font-mono mb-4 text-center">
          End-to-End Safe Execution Pipeline
        </h3>

        <div className="flex flex-col md:flex-row items-center justify-between gap-3 text-center">
          {["Source Code", "Static AST", "Smell Detection", "AI Candidate", "Temp Sandbox", "Audit & PDF"].map(
            (node, idx, arr) => (
              <div key={node} className="flex items-center gap-2 w-full md:w-auto">
                <div className="flex-1 md:flex-none p-3 rounded-app-sm bg-[var(--bg-elevated)] border border-token text-xs font-semibold text-[var(--text-primary)]">
                  {node}
                </div>
                {idx < arr.length - 1 && (
                  <ArrowRight className="h-4 w-4 text-[var(--brand-indigo)] shrink-0 hidden md:block" />
                )}
              </div>
            )
          )}
        </div>
      </Card>

      {/* Module Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {architecturalModules.map((mod) => {
          const Icon = mod.icon
          return (
            <Card key={mod.name} className="p-5 flex flex-col justify-between">
              <div>
                <div className="h-10 w-10 rounded-app-sm bg-[var(--brand-glow)] flex items-center justify-center text-[var(--brand-indigo)] mb-3">
                  <Icon className="h-5 w-5" />
                </div>
                <h4 className="text-base font-bold text-[var(--text-primary)] mb-3">
                  {mod.name}
                </h4>
                <ul className="space-y-2 text-xs text-[var(--text-muted)]">
                  {mod.details.map((item, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <CheckCircle2 className="h-3.5 w-3.5 text-[var(--brand-teal)] shrink-0 mt-0.5" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </Card>
          )
        })}
      </div>
    </div>
  )
}
