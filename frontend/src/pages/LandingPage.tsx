import { Link } from "react-router-dom"
import { motion } from "framer-motion"
import {
  ShieldAlert,
  Sparkles,
  ArrowRight,
  GitBranch,
  CheckCircle2,
  Lock,
  Layers,
  Zap,
  Code2,
  FileCheck2,
  Cpu
} from "lucide-react"
import { Button } from "@/components/ui/Button"
import { Card } from "@/components/ui/Card"
import { ThemeToggle } from "@/components/ui/ThemeToggle"
import { useReducedMotion } from "@/hooks/useReducedMotion"

export function LandingPage() {
  const prefersReduced = useReducedMotion()

  const pipelineSteps = [
    { title: "Code", desc: "Upload ZIP, GitHub, or snippet", icon: Code2, step: "01" },
    { title: "Scan", desc: "12 deterministic detectors", icon: Cpu, step: "02" },
    { title: "Explain", desc: "Plain English & real-life analogies", icon: Sparkles, step: "03" },
    { title: "Fix", desc: "AI unified-diff suggestions", icon: GitBranch, step: "04" },
    { title: "Validate", desc: "Temp sandbox compiler checks", icon: FileCheck2, step: "05" },
    { title: "Report", desc: "Audit logs & print-ready PDF", icon: CheckCircle2, step: "06" },
  ]

  const features = [
    {
      title: "Review-First Guarantee",
      desc: "AI never silently modifies your files. Every change requires explicit developer review with backups and guaranteed one-click Undo.",
      icon: Lock,
    },
    {
      title: "Beginner-First Clarity",
      desc: "Every finding is translated into plain English with real-world analogies and instant tooltips on all technical terms.",
      icon: Sparkles,
    },
    {
      title: "Zero Hallucination / Honest Validation",
      desc: "If no unit tests exist, RefactorMind honestly labels it 'Validation limited' — never pretending synthetic tests passed.",
      icon: ShieldAlert,
    },
    {
      title: "Deterministic + AI Separation",
      desc: "Static AST metrics calculate cyclomatic complexity and smells locally. AI is only invoked for explainability and diff proposals.",
      icon: Layers,
    },
    {
      title: "Top 5 Quick Wins",
      desc: "Instantly surface the lowest-effort, highest-impact refactoring opportunities to rapidly clear technical debt.",
      icon: Zap,
    },
    {
      title: "Built-in Security Sandboxing",
      desc: "Automated secret redaction, strict path-traversal prevention, and isolated compiler validation prevent untrusted code execution.",
      icon: CheckCircle2,
    },
  ]

  return (
    <div className="min-h-screen bg-app flex flex-col selection:bg-[var(--brand-indigo)] selection:text-white">
      {/* Top Navigation */}
      <nav className="h-20 border-b border-token bg-[var(--bg-surface)]/80 backdrop-blur-md sticky top-0 z-40 px-6 sm:px-12 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-app bg-brand-gradient text-white shadow-soft">
            <Layers className="h-6 w-6" />
          </div>
          <div>
            <span className="text-xl font-bold tracking-tight gradient-brand-text">
              RefactorMind AI
            </span>
            <span className="hidden sm:inline-block ml-2 text-xs font-mono text-[var(--text-muted)] border border-token px-2 py-0.5 rounded-full">
              Final Year Project
            </span>
          </div>
        </Link>

        <div className="flex items-center gap-4">
          <Link
            to="/architecture"
            className="text-sm font-medium text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors hidden md:block"
          >
            Architecture Pipeline
          </Link>
          <Link
            to="/app/learn"
            className="text-sm font-medium text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors hidden sm:block"
          >
            Learn Center
          </Link>
          <ThemeToggle />
          <Link to="/app">
            <Button variant="default" size="sm">
              Open App
              <ArrowRight className="h-4 w-4 ml-1" />
            </Button>
          </Link>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="relative px-6 pt-16 pb-24 md:pt-24 md:pb-32 max-w-6xl mx-auto text-center flex flex-col items-center">
        {/* Subtle decorative glow */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-[var(--brand-indigo)]/15 rounded-full blur-3xl pointer-events-none" />

        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[var(--brand-glow)] border border-[var(--brand-indigo)]/30 text-xs text-[var(--brand-indigo)] font-semibold mb-6">
          <Sparkles className="h-3.5 w-3.5" />
          <span>The Review-First Legacy Code Assistant</span>
        </div>

        <h1 className="text-4xl sm:text-6xl md:text-7xl font-extrabold tracking-tight text-[var(--text-primary)] max-w-4xl mb-6">
          Scan. Understand. <br />
          <span className="gradient-brand-text">Fix safely.</span>
        </h1>

        <p className="text-lg sm:text-xl text-[var(--text-muted)] max-w-2xl mb-10 leading-relaxed">
          RefactorMind inspects legacy Python and JavaScript code, translates architectural anti-patterns into plain English, and provides verified diff proposals before anything touches your repository.
        </p>

        <div className="flex flex-col sm:flex-row items-center gap-4 w-full sm:w-auto">
          <Link to="/app/new" className="w-full sm:w-auto">
            <Button size="lg" className="w-full sm:w-auto text-base px-8 h-12 shadow-glass">
              Start Free Code Scan
              <ArrowRight className="h-5 w-5 ml-2" />
            </Button>
          </Link>
          <Link to="/app/runs/latest" className="w-full sm:w-auto">
            <Button variant="secondary" size="lg" className="w-full sm:w-auto text-base px-6 h-12">
              Explore Live Analysis Scan
            </Button>
          </Link>
        </div>

        {/* Animated 6-Step Pipeline */}
        <div className="mt-20 w-full">
          <p className="text-xs font-mono uppercase tracking-widest text-[var(--text-dim)] mb-6 text-center">
            How It Works — The Safe Refactoring Pipeline
          </p>

          <div className="grid grid-cols-2 md:grid-cols-6 gap-3 sm:gap-4">
            {pipelineSteps.map((step, idx) => {
              const Icon = step.icon
              return (
                <motion.div
                  key={step.title}
                  initial={{ opacity: 0, y: 15 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: prefersReduced ? 0 : idx * 0.1, duration: 0.4 }}
                  className="p-4 rounded-app border border-token bg-[var(--bg-surface)] flex flex-col items-center text-center relative group hover:border-[var(--brand-indigo)]/50 transition-all shadow-soft"
                >
                  <span className="text-[10px] font-mono font-bold text-[var(--brand-teal)] mb-2">
                    {step.step}
                  </span>
                  <div className="h-10 w-10 rounded-full bg-[var(--bg-elevated)] flex items-center justify-center text-[var(--brand-indigo)] mb-3 group-hover:scale-110 transition-transform">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h4 className="text-sm font-semibold text-[var(--text-primary)] mb-1">
                    {step.title}
                  </h4>
                  <p className="text-[11px] text-[var(--text-muted)] leading-tight">
                    {step.desc}
                  </p>
                </motion.div>
              )
            })}
          </div>
        </div>
      </section>

      {/* Feature Grid */}
      <section className="px-6 py-20 bg-[var(--bg-surface)] border-y border-token">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-2xl sm:text-4xl font-bold text-[var(--text-primary)] mb-3">
              Engineered for Trust & Honest Metrics
            </h2>
            <p className="text-[var(--text-muted)] max-w-xl mx-auto text-sm sm:text-base">
              Built specifically for academic evaluation and enterprise legacy audits where accuracy and developer agency matter most.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {features.map((feature) => {
              const Icon = feature.icon
              return (
                <Card key={feature.title} glass className="flex flex-col p-6 hover:-translate-y-1 transition-all">
                  <div className="h-10 w-10 rounded-app-sm bg-[var(--brand-glow)] flex items-center justify-center text-[var(--brand-indigo)] mb-4">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="text-lg font-semibold text-[var(--text-primary)] mb-2">
                    {feature.title}
                  </h3>
                  <p className="text-sm text-[var(--text-muted)] leading-relaxed">
                    {feature.desc}
                  </p>
                </Card>
              )
            })}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="mt-auto border-t border-token py-8 px-6 text-center text-xs text-[var(--text-muted)] flex flex-col sm:flex-row items-center justify-between max-w-6xl mx-auto w-full">
        <div>
          <span className="font-semibold text-[var(--text-primary)]">RefactorMind AI</span> — B.Tech Final Year Project Demo
        </div>
        <div className="flex gap-4 mt-4 sm:mt-0">
          <Link to="/architecture" className="hover:text-[var(--text-primary)]">Architecture</Link>
          <Link to="/app/learn" className="hover:text-[var(--text-primary)]">Anti-Patterns</Link>
          <Link to="/app/audit" className="hover:text-[var(--text-primary)]">Audit Trail</Link>
        </div>
      </footer>
    </div>
  )
}
