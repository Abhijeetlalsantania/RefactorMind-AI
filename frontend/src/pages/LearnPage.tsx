import { useState, useEffect } from "react"
import {
  BookOpen,
  Check,
  AlertOctagon,
  HelpCircle,
  Code2,
  Sparkles,
  Search,
  Loader2,
  AlertTriangle
} from "lucide-react"
import { Card } from "@/components/ui/Card"
import { Badge } from "@/components/ui/Badge"
import { SimpleTooltip } from "@/components/ui/Tooltip"
import { apiClient, type AntiPatternGuide, type GlossaryTerm } from "@/lib/api-client"

export function LearnPage() {
  const [patterns, setPatterns] = useState<AntiPatternGuide[]>([])
  const [glossary, setGlossary] = useState<GlossaryTerm[]>([])
  const [selectedPattern, setSelectedPattern] = useState<AntiPatternGuide | null>(null)
  const [categoryFilter, setCategoryFilter] = useState<string>("all")
  const [searchQuery, setSearchQuery] = useState("")
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let isMounted = true
    async function loadKnowledge() {
      setIsLoading(true)
      try {
        const [patData, glossData] = await Promise.all([
          apiClient.getAntiPatterns(),
          apiClient.getGlossaryTerms(),
        ])
        if (!isMounted) return
        setPatterns(patData)
        setGlossary(glossData)
        if (patData.length > 0) setSelectedPattern(patData[0])
      } catch (err: any) {
        if (isMounted) setError(err.message || "Failed to load knowledge base from SQLite.")
      } finally {
        if (isMounted) setIsLoading(false)
      }
    }
    loadKnowledge()
    return () => {
      isMounted = false
    }
  }, [])

  const filteredPatterns = patterns.filter((p) => {
    const matchesSearch =
      p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.what_is_it.toLowerCase().includes(searchQuery.toLowerCase())

    if (!matchesSearch) return false
    if (categoryFilter === "all") return true
    return p.category === categoryFilter
  })

  if (isLoading) {
    return (
      <div className="py-24 text-center space-y-3 max-w-md mx-auto">
        <Loader2 className="h-8 w-8 animate-spin text-[var(--brand-indigo)] mx-auto" />
        <p className="text-xs text-[var(--text-muted)] font-mono">Loading knowledge base from SQLite...</p>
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

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      {/* Page Title & Glossary Highlights */}
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[var(--text-primary)] flex items-center gap-2">
          <BookOpen className="h-6 w-6 text-[var(--brand-indigo)]" />
          Anti-Pattern Knowledge Base & Pedagogy
        </h1>
        <p className="text-sm text-[var(--text-muted)] mt-1">
          Explore the {patterns.length} SQLite-backed legacy code smells, architectural trade-offs, and refactoring examples.
        </p>
      </div>

      {/* Interactive Glossary Banner */}
      <Card glass className="p-4 border-token bg-[var(--bg-elevated)]">
        <div className="flex items-center gap-2 mb-2">
          <Sparkles className="h-4 w-4 text-[var(--brand-indigo)]" />
          <span className="text-xs font-bold text-[var(--text-primary)] uppercase tracking-wider">
            Interactive Technical Glossary (Hover for Definitions)
          </span>
        </div>
        <div className="flex flex-wrap gap-2">
          {glossary.map((item) => (
            <SimpleTooltip key={item.term} content={item.definition}>
              <span className="px-2.5 py-1 rounded-full text-xs font-mono font-medium bg-[var(--bg-surface)] border border-token text-[var(--brand-indigo)] hover:border-[var(--brand-indigo)] cursor-help transition-all">
                {item.term}
              </span>
            </SimpleTooltip>
          ))}
        </div>
      </Card>

      {/* Search & Category Filter */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-2 px-3 py-1.5 rounded-app-sm bg-[var(--bg-elevated)] border border-token text-xs text-[var(--text-primary)] flex-1 max-w-sm">
          <Search className="h-3.5 w-3.5 text-[var(--text-dim)] shrink-0" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Filter by smell name or keyword..."
            className="w-full bg-transparent placeholder:text-[var(--text-muted)] focus:outline-none"
          />
        </div>

        <div className="flex items-center gap-1.5 flex-wrap">
          {["all", "complexity", "architecture", "security", "coupling", "style"].map((cat) => (
            <button
              key={cat}
              onClick={() => setCategoryFilter(cat)}
              className={`px-3 py-1 rounded-app-sm text-xs font-semibold uppercase tracking-wider transition-all cursor-pointer ${
                categoryFilter === cat
                  ? "bg-[var(--brand-indigo)] text-white shadow-soft"
                  : "bg-[var(--bg-surface)] text-[var(--text-muted)] hover:bg-[var(--bg-elevated)]"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Anti-Pattern List Selector */}
        <div className="lg:col-span-4 space-y-2 max-h-[750px] overflow-y-auto pr-1">
          {filteredPatterns.map((pattern) => {
            const isSelected = selectedPattern?.id === pattern.id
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
                <div className="flex items-center justify-between text-[11px] text-[var(--text-dim)] font-mono">
                  <span>{pattern.id}</span>
                  <span className="text-[var(--brand-teal)]">{pattern.confidence}</span>
                </div>
              </Card>
            )
          })}
        </div>

        {/* Detailed Explanation Panel */}
        <div className="lg:col-span-8 space-y-5">
          {selectedPattern && (
            <Card glass className="p-6 space-y-5">
              <div className="border-b border-token pb-4 flex items-start justify-between">
                <div>
                  <span className="text-xs font-mono text-[var(--brand-indigo)] font-bold">
                    RULE ID: {selectedPattern.id} • {selectedPattern.confidence}
                  </span>
                  <h2 className="text-2xl font-bold text-[var(--text-primary)] mt-1">
                    {selectedPattern.name}
                  </h2>
                  <p className="text-xs text-[var(--text-muted)] font-mono mt-1">
                    Detection Metric: {selectedPattern.metric_rule}
                  </p>
                </div>

                <Badge variant="brand" className="text-xs uppercase font-mono">
                  {selectedPattern.severity}
                </Badge>
              </div>

              {/* Beginner Mode Analogy Box */}
              <div className="p-3.5 rounded-app-sm bg-[var(--brand-glow)] border border-[var(--brand-indigo)]/30 space-y-1">
                <span className="text-xs font-bold text-[var(--brand-indigo)] flex items-center gap-1.5 uppercase tracking-wider">
                  <Sparkles className="h-4 w-4" />
                  Beginner-First Real-World Analogy
                </span>
                <p className="text-xs text-[var(--text-primary)] leading-relaxed italic">
                  "{selectedPattern.beginner_analogy}"
                </p>
              </div>

              {/* What is it? */}
              <div className="space-y-1.5">
                <h3 className="text-sm font-semibold text-[var(--text-primary)] flex items-center gap-2">
                  <HelpCircle className="h-4 w-4 text-[var(--brand-teal)]" />
                  Technical Overview
                </h3>
                <p className="text-sm text-[var(--text-muted)] leading-relaxed">
                  {selectedPattern.what_is_it}
                </p>
              </div>

              {/* Why it hurts */}
              <div className="space-y-1.5">
                <h3 className="text-sm font-semibold text-[var(--text-primary)] flex items-center gap-2">
                  <AlertOctagon className="h-4 w-4 text-[var(--severity-critical)]" />
                  Why it hurts software quality
                </h3>
                <p className="text-sm text-[var(--text-muted)] leading-relaxed">
                  {selectedPattern.why_it_hurts}
                </p>
              </div>

              {/* When it's OK */}
              <div className="space-y-1.5">
                <h3 className="text-sm font-semibold text-[var(--text-primary)] flex items-center gap-2">
                  <Check className="h-4 w-4 text-[var(--semantic-success)]" />
                  When is it acceptable? (Pragmatic Trade-off)
                </h3>
                <p className="text-sm text-[var(--text-muted)] leading-relaxed">
                  {selectedPattern.when_its_ok}
                </p>
              </div>

              {/* Before vs After Code Comparison */}
              <div className="space-y-3 pt-2">
                <h3 className="text-sm font-semibold text-[var(--text-primary)] flex items-center gap-2">
                  <Code2 className="h-4 w-4 text-[var(--brand-indigo)]" />
                  Before vs. After Refactoring Diff
                </h3>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <span className="text-[11px] font-semibold text-[var(--severity-critical)] uppercase tracking-wider flex items-center gap-1">
                      <span className="h-2 w-2 rounded-full bg-[var(--severity-critical)]" />
                      Before (Legacy Smell)
                    </span>
                    <pre className="p-3 rounded-app-sm bg-[var(--bg-elevated)] border border-token text-[11px] font-mono text-[var(--text-muted)] overflow-x-auto whitespace-pre leading-relaxed">
                      {selectedPattern.before_code}
                    </pre>
                  </div>

                  <div className="space-y-1">
                    <span className="text-[11px] font-semibold text-[var(--semantic-success)] uppercase tracking-wider flex items-center gap-1">
                      <span className="h-2 w-2 rounded-full bg-[var(--semantic-success)]" />
                      After (Clean Refactor)
                    </span>
                    <pre className="p-3 rounded-app-sm bg-[var(--bg-elevated)] border border-token text-[11px] font-mono text-[var(--text-primary)] overflow-x-auto whitespace-pre leading-relaxed">
                      {selectedPattern.after_code}
                    </pre>
                  </div>
                </div>
              </div>
            </Card>
          )}
        </div>
      </div>
    </div>
  )
}
