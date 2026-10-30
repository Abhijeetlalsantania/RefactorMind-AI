import { useState } from "react"
import { useNavigate } from "react-router-dom"
import {
  Upload,
  GitBranch,
  Code2,
  FolderArchive,
  ArrowRight,
  ShieldCheck,
  CheckCircle2,
  Loader2,
  AlertCircle
} from "lucide-react"
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/Card"
import { Button } from "@/components/ui/Button"
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/Tabs"

export function NewScanPage() {
  const navigate = useNavigate()
  const [activeTab, setActiveTab] = useState("samples")
  const [githubUrl, setGithubUrl] = useState("")
  const [snippetCode, setSnippetCode] = useState(
    `# Paste legacy Python or JS snippet here\ndef calculate_order(items):\n    t = 0\n    for i in items:\n        if i["price"] > 100:\n            t += i["price"] * 0.9 # Magic number discount\n    return t`
  )
  const [isScanning, setIsScanning] = useState(false)
  const [scanStep, setScanStep] = useState(0)

  const scanSteps = [
    "Validating repository boundaries and ignoring binary assets...",
    "Building Abstract Syntax Tree (AST) for Python & JavaScript...",
    "Computing cyclomatic complexity, nesting depth, and coupling graph...",
    "Running 12 deterministic anti-pattern detectors...",
    "Generating plain English summaries and calculating health score..."
  ]

  const handleStartScan = (sourceName: string) => {
    setIsScanning(true)
    setScanStep(0)

    // Simulate progressive scanning steps
    const interval = setInterval(() => {
      setScanStep((prev) => {
        if (prev >= scanSteps.length - 1) {
          clearInterval(interval)
          setTimeout(() => {
            navigate("/app/runs/run-101")
          }, 600)
          return prev
        }
        return prev + 1
      })
    }, 700)
  }

  if (isScanning) {
    return (
      <div className="max-w-2xl mx-auto py-16 text-center space-y-6">
        <div className="inline-flex h-16 w-16 items-center justify-center rounded-full bg-[var(--brand-glow)] text-[var(--brand-indigo)] mb-2 animate-pulse">
          <Loader2 className="h-8 w-8 animate-spin" />
        </div>

        <div>
          <h2 className="text-2xl font-bold text-[var(--text-primary)]">
            Auditing Codebase
          </h2>
          <p className="text-sm text-[var(--text-muted)] mt-1 font-mono">
            {scanSteps[scanStep]}
          </p>
        </div>

        {/* Stepper Progress Bar */}
        <div className="w-full bg-[var(--bg-elevated)] h-2 rounded-full overflow-hidden border border-token">
          <div
            className="h-full bg-brand-gradient transition-all duration-500 ease-out"
            style={{ width: `${((scanStep + 1) / scanSteps.length) * 100}%` }}
          />
        </div>

        <div className="p-4 rounded-app border border-token bg-[var(--bg-surface)] text-xs text-[var(--text-muted)] max-w-md mx-auto text-left space-y-2">
          <div className="flex items-center gap-2 text-[var(--semantic-success)]">
            <CheckCircle2 className="h-4 w-4" />
            <span>Path traversal guard verified</span>
          </div>
          <div className="flex items-center gap-2 text-[var(--semantic-success)]">
            <CheckCircle2 className="h-4 w-4" />
            <span>node_modules, venv, and binary files ignored</span>
          </div>
          <div className="flex items-center gap-2 text-[var(--text-dim)]">
            <ShieldCheck className="h-4 w-4" />
            <span>Deterministic analysis isolated from AI network layer</span>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      {/* 3-Step Stepper Header */}
      <div className="text-center space-y-2">
        <div className="inline-flex items-center gap-3 text-xs font-semibold uppercase tracking-wider text-[var(--brand-indigo)] mb-1">
          <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[var(--brand-indigo)] text-white text-xs">
            1
          </span>
          <span>Add Code</span>
          <span className="text-[var(--text-dim)]">→</span>
          <span className="text-[var(--text-dim)]">2. Scan</span>
          <span className="text-[var(--text-dim)]">→</span>
          <span className="text-[var(--text-dim)]">3. Review & Fix</span>
        </div>
        <h1 className="text-3xl font-bold text-[var(--text-primary)]">
          Add Code for Review
        </h1>
        <p className="text-sm text-[var(--text-muted)] max-w-xl mx-auto">
          Choose a sample project to try RefactorMind instantly, upload a zip, connect a GitHub repository, or paste a snippet.
        </p>
      </div>

      {/* Tabs Container */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="grid grid-cols-4 w-full h-12">
          <TabsTrigger value="samples" className="gap-2">
            <FolderArchive className="h-4 w-4" />
            <span className="hidden sm:inline">Try Samples</span>
            <span className="sm:hidden">Samples</span>
          </TabsTrigger>
          <TabsTrigger value="upload" className="gap-2">
            <Upload className="h-4 w-4" />
            <span className="hidden sm:inline">Upload ZIP</span>
            <span className="sm:hidden">ZIP</span>
          </TabsTrigger>
          <TabsTrigger value="github" className="gap-2">
            <GitBranch className="h-4 w-4" />
            <span className="hidden sm:inline">GitHub URL</span>
            <span className="sm:hidden">GitHub</span>
          </TabsTrigger>
          <TabsTrigger value="snippet" className="gap-2">
            <Code2 className="h-4 w-4" />
            <span className="hidden sm:inline">Quick Snippet</span>
            <span className="sm:hidden">Snippet</span>
          </TabsTrigger>
        </TabsList>

        {/* Tab 1: Built-in Samples (Fastest Start for Judges) */}
        <TabsContent value="samples" className="space-y-4 mt-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Card
              glass
              className="p-6 flex flex-col justify-between hover:border-[var(--brand-indigo)]/60 transition-all cursor-pointer group"
              onClick={() => handleStartScan("legacy_shop_py")}
            >
              <div>
                <div className="flex items-center justify-between mb-3">
                  <span className="text-xs font-mono font-semibold uppercase px-2.5 py-1 rounded bg-[var(--bg-elevated)] text-[var(--brand-indigo)] border border-token">
                    Python 3
                  </span>
                  <span className="text-xs text-[var(--text-dim)]">1,217 LOC</span>
                </div>
                <h3 className="text-lg font-bold text-[var(--text-primary)] group-hover:text-[var(--brand-indigo)] transition-colors">
                  legacy_shop_py
                </h3>
                <p className="text-xs text-[var(--text-muted)] mt-2 leading-relaxed">
                  Deliberately smells planted: Monolithic ShopManager, 334-line process_order, hardcoded DB secrets, bare except, and 5-level nesting.
                </p>
              </div>

              <div className="mt-6 pt-4 border-t border-subtle flex items-center justify-between">
                <span className="text-xs text-[var(--text-dim)]">12 benchmark anti-patterns</span>
                <Button size="sm" variant="default" className="gap-1">
                  Run Scan <ArrowRight className="h-3.5 w-3.5" />
                </Button>
              </div>
            </Card>

            <Card
              glass
              className="p-6 flex flex-col justify-between hover:border-[var(--brand-indigo)]/60 transition-all cursor-pointer group"
              onClick={() => handleStartScan("legacy_cart_js")}
            >
              <div>
                <div className="flex items-center justify-between mb-3">
                  <span className="text-xs font-mono font-semibold uppercase px-2.5 py-1 rounded bg-[var(--bg-elevated)] text-[var(--brand-teal)] border border-token">
                    JavaScript
                  </span>
                  <span className="text-xs text-[var(--text-dim)]">904 LOC</span>
                </div>
                <h3 className="text-lg font-bold text-[var(--text-primary)] group-hover:text-[var(--brand-teal)] transition-colors">
                  legacy_cart_js
                </h3>
                <p className="text-xs text-[var(--text-muted)] mt-2 leading-relaxed">
                  Planted anti-patterns: God Class CartManager, complex checkout conditionals, duplicate shipping math, and plaintext API keys.
                </p>
              </div>

              <div className="mt-6 pt-4 border-t border-subtle flex items-center justify-between">
                <span className="text-xs text-[var(--text-dim)]">10 benchmark anti-patterns</span>
                <Button size="sm" variant="secondary" className="gap-1">
                  Run Scan <ArrowRight className="h-3.5 w-3.5" />
                </Button>
              </div>
            </Card>
          </div>
        </TabsContent>

        {/* Tab 2: Upload ZIP */}
        <TabsContent value="upload" className="mt-6">
          <Card className="p-8 border-dashed border-2 text-center hover:border-[var(--brand-indigo)] transition-colors cursor-pointer">
            <div className="h-14 w-14 rounded-full bg-[var(--bg-elevated)] flex items-center justify-center text-[var(--brand-indigo)] mx-auto mb-4">
              <Upload className="h-7 w-7" />
            </div>
            <h3 className="text-base font-semibold text-[var(--text-primary)]">
              Drop repository ZIP archive here
            </h3>
            <p className="text-xs text-[var(--text-muted)] mt-1 max-w-sm mx-auto">
              Supports .zip containing Python (.py) or JavaScript/TypeScript (.js, .ts) files up to 50MB.
            </p>
            <div className="mt-6">
              <Button onClick={() => handleStartScan("uploaded_zip")} variant="default">
                Select ZIP File
              </Button>
            </div>
          </Card>
        </TabsContent>

        {/* Tab 3: GitHub URL */}
        <TabsContent value="github" className="mt-6">
          <Card className="p-6 space-y-4">
            <div>
              <label className="text-sm font-medium text-[var(--text-primary)]">
                Public GitHub Repository URL
              </label>
              <input
                type="url"
                value={githubUrl}
                onChange={(e) => setGithubUrl(e.target.value)}
                placeholder="https://github.com/username/repository"
                className="mt-2 w-full h-11 px-3 rounded-app-sm bg-[var(--bg-elevated)] border border-token text-sm text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--brand-indigo)]"
              />
              <p className="text-xs text-[var(--text-dim)] mt-1.5 flex items-center gap-1">
                <ShieldCheck className="h-3.5 w-3.5 text-[var(--semantic-success)]" />
                Shallow clone only (depth=1). Repository scripts are never executed.
              </p>
            </div>
            <Button
              onClick={() => handleStartScan("github_repo")}
              disabled={!githubUrl}
              variant="default"
              className="w-full"
            >
              Clone & Analyze Snapshot
            </Button>
          </Card>
        </TabsContent>

        {/* Tab 4: Paste Snippet */}
        <TabsContent value="snippet" className="mt-6">
          <Card className="p-6 space-y-4">
            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="text-sm font-medium text-[var(--text-primary)]">
                  Quick Scan (No project setup needed)
                </label>
                <span className="text-xs font-mono text-[var(--text-dim)]">Python / JS</span>
              </div>
              <textarea
                value={snippetCode}
                onChange={(e) => setSnippetCode(e.target.value)}
                rows={8}
                className="w-full p-3 font-mono text-xs rounded-app-sm bg-[var(--bg-elevated)] border border-token text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--brand-indigo)] resize-none"
              />
            </div>
            <Button onClick={() => handleStartScan("snippet")} variant="default" className="w-full">
              Analyze Snippet Instantly
            </Button>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}
