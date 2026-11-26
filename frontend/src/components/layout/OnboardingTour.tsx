import { useState, useEffect } from "react"
import {
  Sparkles,
  ShieldCheck,
  Code2,
  GitBranch,
  Terminal,
  ArrowRight,
  CheckCircle2,
  X,
  Presentation
} from "lucide-react"
import { Button } from "@/components/ui/Button"
import { Card } from "@/components/ui/Card"

interface OnboardingTourProps {
  forceOpen?: boolean
  onClose?: () => void
}

const TOUR_STEPS = [
  {
    title: "Welcome to RefactorMind AI",
    badge: "Scan • Understand • Fix Safely",
    icon: Sparkles,
    description:
      "A review-first legacy code refactoring assistant. RefactorMind scans code with AST parsers, detects 12 architectural smells, generates minimal unified diffs, and validates them in an isolated sandbox.",
    highlight: "Core Principle: Never auto-apply. Every change requires explicit developer approval with one-click Undo.",
  },
  {
    title: "1. 4 Flexible Intake Options",
    badge: "Multi-Intake Engine",
    icon: Code2,
    description:
      "Analyze code via pre-loaded academic benchmarks (legacy-shop, legacy-cart), upload ZIP archives, connect a GitHub repository, or instantly scan a pasted snippet in your browser without creating a project.",
    highlight: "Security Guard: Path traversal protection, zip bomb limits, and automatic exclusions of .git and node_modules.",
  },
  {
    title: "2. Twelve Planted Smell Detectors",
    badge: "AST + Metric Engine",
    icon: ShieldCheck,
    description:
      "Detects Long Method, Deep Nesting, God Class, Complex Conditionals, Magic Numbers, Broad Excepts, Excessive Coupling, and more. All findings clearly indicate whether they are Measured (metric) or Heuristic.",
    highlight: "Normalized 0-100 Code Health Score with A-F grading and estimated technical debt hours.",
  },
  {
    title: "3. Truthful Sandboxed Validation",
    badge: "No False Passed",
    icon: Terminal,
    description:
      "Run py_compile / node --check in an isolated temp workspace with timeouts. If a codebase lacks tests, RefactorMind honestly labels it 'Validation limited' — never fabricating false passed tests.",
    highlight: "Review-first diff review with backup snapshots and instant Undo restoration.",
  },
  {
    title: "4. Presentation Mode (Press 'P')",
    badge: "Academic Viva Ready",
    icon: Presentation,
    description:
      "Press 'P' at any time to toggle Presentation Mode: larger typography, hidden distraction chrome, and high-contrast visuals ideal for viva presentations, projectors, and evaluations.",
    highlight: "Explore the /architecture page for an interactive animated pipeline blueprint.",
  },
]

export function OnboardingTour({ forceOpen = false, onClose }: OnboardingTourProps) {
  const [isOpen, setIsOpen] = useState(false)
  const [step, setStep] = useState(0)

  useEffect(() => {
    if (forceOpen) {
      setIsOpen(true)
      return
    }
    const hasSeenTour = localStorage.getItem("refactormind_tour_seen")
    if (!hasSeenTour) {
      setIsOpen(true)
    }
  }, [forceOpen])

  const handleClose = () => {
    setIsOpen(false)
    localStorage.setItem("refactormind_tour_seen", "true")
    if (onClose) onClose()
  }

  const handleNext = () => {
    if (step < TOUR_STEPS.length - 1) {
      setStep((s) => s + 1)
    } else {
      handleClose()
    }
  }

  const handlePrev = () => {
    if (step > 0) setStep((s) => s - 1)
  }

  if (!isOpen) return null

  const current = TOUR_STEPS[step]
  const Icon = current.icon

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-in fade-in-0">
      <Card glass className="max-w-lg w-full p-6 relative shadow-glass border-token space-y-5 animate-in zoom-in-95">
        <button
          onClick={handleClose}
          className="absolute top-4 right-4 text-[var(--text-dim)] hover:text-[var(--text-primary)] cursor-pointer p-1"
          aria-label="Close tour"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-full bg-[var(--brand-glow)] text-[var(--brand-indigo)] flex items-center justify-center shrink-0">
            <Icon className="h-5 w-5" />
          </div>
          <div>
            <span className="text-[10px] font-mono uppercase font-bold text-[var(--brand-teal)]">
              {current.badge}
            </span>
            <h3 className="text-lg font-bold text-[var(--text-primary)]">
              {current.title}
            </h3>
          </div>
        </div>

        <p className="text-xs text-[var(--text-muted)] leading-relaxed">
          {current.description}
        </p>

        <div className="p-3 rounded-app-sm bg-[var(--bg-elevated)] border border-token text-xs text-[var(--brand-indigo)] font-medium">
          💡 {current.highlight}
        </div>

        {/* Step dots & Controls */}
        <div className="flex items-center justify-between pt-3 border-t border-token">
          <div className="flex items-center gap-1.5">
            {TOUR_STEPS.map((_, idx) => (
              <span
                key={idx}
                className={`h-2 rounded-full transition-all ${
                  step === idx
                    ? "w-6 bg-[var(--brand-indigo)]"
                    : "w-2 bg-[var(--border-color)]"
                }`}
              />
            ))}
          </div>

          <div className="flex items-center gap-2">
            {step > 0 && (
              <Button variant="ghost" size="sm" onClick={handlePrev} className="text-xs">
                Back
              </Button>
            )}
            <Button variant="default" size="sm" onClick={handleNext} className="gap-1.5 text-xs">
              {step === TOUR_STEPS.length - 1 ? "Get Started" : "Next"}
              {step < TOUR_STEPS.length - 1 && <ArrowRight className="h-3.5 w-3.5" />}
            </Button>
          </div>
        </div>
      </Card>
    </div>
  )
}
