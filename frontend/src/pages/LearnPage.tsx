import { useState } from "react"
import { BookOpen, Check, AlertOctagon, HelpCircle, Code2 } from "lucide-react"
import { Card } from "@/components/ui/Card"
import { Badge } from "@/components/ui/Badge"
import { mockAntiPatternsGuide } from "@/lib/mock-data"

export function LearnPage() {
  const [selectedPattern, setSelectedPattern] = useState(mockAntiPatternsGuide[0])

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[var(--text-primary)] flex items-center gap-2">
          <BookOpen className="h-6 w-6 text-[var(--brand-indigo)]" />
          Anti-Pattern Knowledge Base
        </h1>
        <p className="text-sm text-[var(--text-muted)] mt-1">
          Master legacy code smells, understand architectural trade-offs, and learn safe refactoring techniques.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Anti-Pattern List Selector */}
        <div className="lg:col-span-4 space-y-2">
          {mockAntiPatternsGuide.map((pattern) => {
            const isSelected = selectedPattern.id === pattern.id
            return (
              <Card
                key={pattern.id}
                className={`p-3.5 cursor-pointer transition-all border-token ${
                  isSelected
                    ? "bg-[var(--brand-glow)] border-[var(--brand-indigo)] shadow-soft"
                    : "bg-[var(--bg-surface)] hover:bg-[var(--bg-elevated)]"
                }`}
                onClick={() => setSelectedPattern(pattern)}
              >
                <div className="flex items-center justify-between mb-1">
                  <h4 className="text-sm font-semibold text-[var(--text-primary)]">
                    {pattern.name}
                  </h4>
                  <Badge variant="outline" className="text-[10px] uppercase font-mono">
                    {pattern.severity}
                  </Badge>
                </div>
                <p className="text-xs text-[var(--text-muted)] line-clamp-1">
                  {pattern.whatIsIt}
                </p>
              </Card>
            )
          })}
        </div>

        {/* Detailed Explanation Panel */}
        <div className="lg:col-span-8 space-y-5">
          <Card glass className="p-6 space-y-6">
            <div className="border-b border-token pb-4">
              <span className="text-xs font-mono text-[var(--brand-indigo)] font-bold">
                RULE ID: {selectedPattern.id}
              </span>
              <h2 className="text-2xl font-bold text-[var(--text-primary)] mt-1">
                {selectedPattern.name}
              </h2>
            </div>

            {/* What is it? */}
            <div className="space-y-1.5">
              <h3 className="text-sm font-semibold text-[var(--text-primary)] flex items-center gap-2">
                <HelpCircle className="h-4 w-4 text-[var(--brand-teal)]" />
                What is it?
              </h3>
              <p className="text-sm text-[var(--text-muted)] leading-relaxed">
                {selectedPattern.whatIsIt}
              </p>
            </div>

            {/* Why it hurts */}
            <div className="space-y-1.5">
              <h3 className="text-sm font-semibold text-[var(--text-primary)] flex items-center gap-2">
                <AlertOctagon className="h-4 w-4 text-[var(--severity-critical)]" />
                Why it hurts software quality
              </h3>
              <p className="text-sm text-[var(--text-muted)] leading-relaxed">
                {selectedPattern.whyItHurts}
              </p>
            </div>

            {/* When it's OK */}
            <div className="space-y-1.5">
              <h3 className="text-sm font-semibold text-[var(--text-primary)] flex items-center gap-2">
                <Check className="h-4 w-4 text-[var(--semantic-success)]" />
                When is it acceptable?
              </h3>
              <p className="text-sm text-[var(--text-muted)] leading-relaxed">
                {selectedPattern.whenItsOk}
              </p>
            </div>

            {/* Before vs After Code Comparison */}
            <div className="space-y-3 pt-2">
              <h3 className="text-sm font-semibold text-[var(--text-primary)] flex items-center gap-2">
                <Code2 className="h-4 w-4 text-[var(--brand-indigo)]" />
                Refactoring Example
              </h3>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <span className="text-[11px] font-semibold text-[var(--severity-critical)] uppercase tracking-wider">
                    Before (Legacy Smell)
                  </span>
                  <pre className="p-3 rounded-app-sm bg-[var(--bg-elevated)] border border-token text-[11px] font-mono text-[var(--text-muted)] overflow-x-auto whitespace-pre leading-relaxed">
                    {selectedPattern.beforeCode}
                  </pre>
                </div>

                <div className="space-y-1">
                  <span className="text-[11px] font-semibold text-[var(--semantic-success)] uppercase tracking-wider">
                    After (Clean Refactor)
                  </span>
                  <pre className="p-3 rounded-app-sm bg-[var(--bg-elevated)] border border-token text-[11px] font-mono text-[var(--text-primary)] overflow-x-auto whitespace-pre leading-relaxed">
                    {selectedPattern.afterCode}
                  </pre>
                </div>
              </div>
            </div>
          </Card>
        </div>
      </div>
    </div>
  )
}
