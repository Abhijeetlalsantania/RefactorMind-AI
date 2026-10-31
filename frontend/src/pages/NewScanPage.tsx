import { useState, useRef } from "react"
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
  AlertCircle,
  FileCode2,
  Sparkles,
  Zap,
  RefreshCw
} from "lucide-react"
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/Card"
import { Button } from "@/components/ui/Button"
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/Tabs"
import { ScoreRing } from "@/components/ui/ScoreRing"
import { SeverityBadge } from "@/components/ui/SeverityBadge"
import { apiClient, type QuickScanResponse, type Finding } from "@/lib/api-client"

export function NewScanPage() {
  const navigate = useNavigate()
  const fileInputRef = useRef<HTMLInputElement>(null)

  const [activeTab, setActiveTab] = useState("samples")
  const [githubUrl, setGithubUrl] = useState("")
  const [projectName, setProjectName] = useState("")
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [snippetCode, setSnippetCode] = useState(
    `# Paste legacy Python or JS snippet here\ndef calculate_order(items, user_id, tax_rate, discount_code, currency, shipping_address, is_gift):\n    # Long parameter list and magic numbers\n    total = 0\n    for item in items:\n        if item["price"] > 1000:\n            total += item["price"] * 0.85\n        else:\n            total += item["price"] * 86400 * 0.05\n    try:\n        save_to_database(total)\n    except:\n        pass # Broad except\n    return total`
  )
  const [snippetLang, setSnippetLang] = useState<"python" | "javascript">("python")

  // Scanning & Polling state
  const [isScanning, setIsScanning] = useState(false)
  const [scanProgressPct, setScanProgressPct] = useState(0)
  const [scanStatusMessage, setScanStatusMessage] = useState("")
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  // Quick scan inline result state
  const [quickScanResult, setQuickScanResult] = useState<QuickScanResponse | null>(null)

  // Poll analysis run until complete
  const pollAnalysisRun = async (runId: string) => {
    const interval = setInterval(async () => {
      try {
        const run = await apiClient.getAnalysisRun(runId)
        setScanProgressPct(run.progress_pct)
        setScanStatusMessage(run.progress_message)

        if (run.status === "COMPLETED") {
          clearInterval(interval)
          setTimeout(() => {
            navigate(`/app/runs/${runId}`)
          }, 600)
        } else if (run.status === "FAILED") {
          clearInterval(interval)
          setIsScanning(false)
          setErrorMessage(run.progress_message || "Analysis failed.")
        }
      } catch (err: any) {
        clearInterval(interval)
        setIsScanning(false)
        setErrorMessage(err.message || "Failed to poll analysis progress.")
      }
    }, 600)
  }

  // 1. Handle Sample Project Scan
  const handleStartSampleScan = async (sampleName: string, title: string) => {
    setIsScanning(true)
    setErrorMessage(null)
    setScanProgressPct(5)
    setScanStatusMessage(`Initializing benchmark repository '${title}'...`)

    try {
      const project = await apiClient.createProject({
        name: title,
        description: `Planted benchmark codebase (${sampleName}) for AST verification`,
        source_type: "sample",
        source_reference: sampleName,
      })

      setScanProgressPct(15)
      setScanStatusMessage("Loading benchmark snapshot files...")
      const snapshot = await apiClient.createSnapshotFromSample(project.id, sampleName)

      setScanProgressPct(25)
      setScanStatusMessage("Queueing deterministic static analysis engine...")
      const run = await apiClient.triggerAnalysis(project.id, snapshot.id)

      await pollAnalysisRun(run.id)
    } catch (err: any) {
      setIsScanning(false)
      setErrorMessage(err.message || "Failed to start sample project scan.")
    }
  }

  // 2. Handle ZIP Upload
  const handleZipUpload = async () => {
    if (!selectedFile) {
      setErrorMessage("Please select a ZIP archive first.")
      return
    }

    setIsScanning(true)
    setErrorMessage(null)
    setScanProgressPct(10)
    setScanStatusMessage("Validating ZIP archive boundaries (Zip-Slip defense)...")

    try {
      const name = projectName.trim() || selectedFile.name.replace(/\.zip$/i, "")
      const project = await apiClient.createProject({
        name,
        description: `Imported from archive: ${selectedFile.name}`,
        source_type: "zip",
      })

      setScanProgressPct(25)
      setScanStatusMessage("Unpacking archive and computing sha256 hash manifest...")
      const snapshot = await apiClient.createSnapshotFromZip(project.id, selectedFile)

      setScanProgressPct(35)
      setScanStatusMessage("Triggering 12 anti-pattern detectors...")
      const run = await apiClient.triggerAnalysis(project.id, snapshot.id)

      await pollAnalysisRun(run.id)
    } catch (err: any) {
      setIsScanning(false)
      setErrorMessage(err.message || "ZIP upload failed.")
    }
  }

  // 3. Handle GitHub URL Clone
  const handleGithubClone = async () => {
    if (!githubUrl.trim()) {
      setErrorMessage("Please provide a valid GitHub repository URL.")
      return
    }

    setIsScanning(true)
    setErrorMessage(null)
    setScanProgressPct(10)
    setScanStatusMessage("Sanitizing repository URL and running shallow git clone...")

    try {
      const name = projectName.trim() || githubUrl.split("/").slice(-1)[0].replace(/\.git$/i, "")
      const project = await apiClient.createProject({
        name,
        description: `Cloned from GitHub: ${githubUrl}`,
        source_type: "github",
        source_reference: githubUrl,
      })

      setScanProgressPct(30)
      setScanStatusMessage("Shallow cloning tree and generating hash manifest...")
      const snapshot = await apiClient.createSnapshotFromGithub(project.id, githubUrl)

      setScanProgressPct(45)
      setScanStatusMessage("Running AST parsers and metric extractors...")
      const run = await apiClient.triggerAnalysis(project.id, snapshot.id)

      await pollAnalysisRun(run.id)
    } catch (err: any) {
      setIsScanning(false)
      setErrorMessage(err.message || "GitHub clone failed.")
    }
  }

  // 4. Handle Quick Snippet Scan
  const handleQuickScan = async () => {
    if (!snippetCode.trim()) {
      setErrorMessage("Snippet cannot be empty.")
      return
    }

    setIsScanning(true)
    setErrorMessage(null)
    setScanProgressPct(40)
    setScanStatusMessage("Parsing snippet AST and running 12 detectors...")

    try {
      const result = await apiClient.quickScan(snippetCode, snippetLang)
      setIsScanning(false)
      setQuickScanResult(result)
    } catch (err: any) {
      setIsScanning(false)
      setErrorMessage(err.message || "Quick scan failed.")
    }
  }

  // Live Scanning Progress Screen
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
            {scanStatusMessage || "Running deterministic static analysis pipeline..."}
          </p>
        </div>

        {/* Real Progress Bar */}
        <div className="w-full bg-[var(--bg-elevated)] h-3 rounded-full overflow-hidden border border-token">
          <div
            className="h-full bg-brand-gradient transition-all duration-300 ease-out"
            style={{ width: `${Math.max(8, scanProgressPct)}%` }}
          />
        </div>
        <div className="flex justify-between text-xs font-mono text-[var(--text-dim)]">
          <span>{scanProgressPct}% complete</span>
          <span>FastAPI Static Engine</span>
        </div>

        <div className="p-4 rounded-app border border-token bg-[var(--bg-surface)] text-xs text-[var(--text-muted)] max-w-md mx-auto text-left space-y-2">
          <div className="flex items-center gap-2 text-[var(--semantic-success)]">
            <CheckCircle2 className="h-4 w-4" />
            <span>Path-traversal and boundary checks active</span>
          </div>
          <div className="flex items-center gap-2 text-[var(--text-muted)]">
            <ShieldCheck className="h-4 w-4 text-[var(--brand-teal)]" />
            <span>Sandbox isolated — no shell scripts executed</span>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-8 max-w-4xl mx-auto">
      {/* Header */}
      <div>
        <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full text-xs font-medium bg-[var(--brand-glow)] text-[var(--brand-indigo)] border border-[var(--border-subtle)] mb-3">
          <ShieldCheck className="h-3.5 w-3.5" />
          Review-First Intake Pipeline
        </div>
        <h1 className="text-3xl font-bold tracking-tight text-[var(--text-primary)]">
          Add Code for Analysis
        </h1>
        <p className="text-sm text-[var(--text-muted)] mt-1">
          Choose an intake method. RefactorMind creates an immutable snapshot with a SHA-256 hash manifest.
        </p>
      </div>

      {/* Error Alert Banner */}
      {errorMessage && (
        <div className="p-4 rounded-app bg-[var(--severity-critical-bg)] border border-[var(--severity-critical)] text-[var(--severity-critical)] flex items-start gap-3 text-sm">
          <AlertCircle className="h-5 w-5 shrink-0 mt-0.5" />
          <div className="flex-1">
            <p className="font-semibold">Intake Validation Notice</p>
            <p className="text-xs opacity-90 mt-0.5">{errorMessage}</p>
          </div>
          <Button variant="ghost" size="sm" onClick={() => setErrorMessage(null)}>
            Dismiss
          </Button>
        </div>
      )}

      {/* Quick Scan Inline Results Modal / Panel */}
      {quickScanResult && (
        <Card glass className="p-6 border-token space-y-6">
          <div className="flex items-center justify-between pb-4 border-b border-token">
            <div className="flex items-center gap-4">
              <ScoreRing
                score={quickScanResult.health_score}
                grade={quickScanResult.health_grade as any}
                size={72}
                strokeWidth={6}
              />
              <div>
                <h2 className="text-lg font-bold text-[var(--text-primary)]">
                  Quick Snippet Audit Results
                </h2>
                <p className="text-xs text-[var(--text-muted)]">
                  Language: <strong className="uppercase">{quickScanResult.language}</strong> | Lines: {quickScanResult.total_lines} | Findings: {quickScanResult.findings.length}
                </p>
              </div>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setQuickScanResult(null)}
            >
              Scan Another Snippet
            </Button>
          </div>

          <div className="space-y-3">
            <h3 className="text-sm font-semibold text-[var(--text-primary)] flex items-center gap-2">
              <Zap className="h-4 w-4 text-[var(--brand-teal)]" />
              Detected Anti-Patterns ({quickScanResult.findings.length})
            </h3>
            <div className="grid gap-2">
              {quickScanResult.findings.map((f, i) => (
                <div
                  key={i}
                  className="p-3 rounded-app border border-token bg-[var(--bg-surface)] flex items-center justify-between text-xs"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <SeverityBadge severity={f.severity as any} />
                      <span className="font-mono font-bold text-[var(--text-primary)]">{f.rule_id}</span>
                      <span className="text-[var(--text-dim)]">Lines {f.line_start}–{f.line_end}</span>
                    </div>
                    <p className="text-[var(--text-muted)]">{f.description}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </Card>
      )}

      {/* Intake Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="grid grid-cols-4 w-full">
          <TabsTrigger value="samples" className="gap-2 text-xs">
            <FolderArchive className="h-4 w-4" />
            <span className="hidden sm:inline">Sample Projects</span>
            <span className="sm:hidden">Samples</span>
          </TabsTrigger>
          <TabsTrigger value="zip" className="gap-2 text-xs">
            <Upload className="h-4 w-4" />
            <span className="hidden sm:inline">Upload ZIP</span>
            <span className="sm:hidden">ZIP</span>
          </TabsTrigger>
          <TabsTrigger value="github" className="gap-2 text-xs">
            <GitBranch className="h-4 w-4" />
            <span className="hidden sm:inline">GitHub URL</span>
            <span className="sm:hidden">GitHub</span>
          </TabsTrigger>
          <TabsTrigger value="snippet" className="gap-2 text-xs">
            <Code2 className="h-4 w-4" />
            <span className="hidden sm:inline">Quick Snippet</span>
            <span className="sm:hidden">Snippet</span>
          </TabsTrigger>
        </TabsList>

        {/* Tab 1: Built-in Benchmark Samples */}
        <TabsContent value="samples" className="mt-6 space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Pre-configured Legacy Benchmarks</CardTitle>
              <CardDescription>
                Zero-setup offline evaluation with known, labelled code smells. Ideal for presentation and viva demonstrations.
              </CardDescription>
            </CardHeader>
            <CardContent className="grid sm:grid-cols-2 gap-4">
              <div className="p-4 rounded-app border border-token bg-[var(--bg-surface)] hover:border-[var(--brand-indigo)] transition-colors flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-mono px-2 py-0.5 rounded bg-[var(--bg-elevated)] text-[var(--brand-indigo)] font-semibold">
                      Python 3
                    </span>
                    <span className="text-xs text-[var(--text-dim)]">1,358 lines</span>
                  </div>
                  <h4 className="font-bold text-[var(--text-primary)]">legacy_shop_py</h4>
                  <p className="text-xs text-[var(--text-muted)] mt-1">
                    E-commerce backend monolith with planted God Class, deep nesting, magic numbers, and duplicate logic.
                  </p>
                  <div className="flex flex-wrap gap-1 mt-3">
                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-[var(--bg-elevated)] text-[var(--text-dim)]">12 smells</span>
                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-[var(--bg-elevated)] text-[var(--text-dim)]">Ground-truth ready</span>
                  </div>
                </div>
                <Button
                  variant="default"
                  size="sm"
                  className="mt-4 w-full gap-2"
                  onClick={() => handleStartSampleScan("legacy_shop_py", "Legacy Shop Monolith (Python)")}
                >
                  Scan Legacy Shop
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </div>

              <div className="p-4 rounded-app border border-token bg-[var(--bg-surface)] hover:border-[var(--brand-teal)] transition-colors flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-mono px-2 py-0.5 rounded bg-[var(--bg-elevated)] text-[var(--brand-teal)] font-semibold">
                      JavaScript / Node
                    </span>
                    <span className="text-xs text-[var(--text-dim)]">1,036 lines</span>
                  </div>
                  <h4 className="font-bold text-[var(--text-primary)]">legacy_cart_js</h4>
                  <p className="text-xs text-[var(--text-muted)] mt-1">
                    Frontend shopping cart module with long functions, uncalled dead routines, and circular coupling.
                  </p>
                  <div className="flex flex-wrap gap-1 mt-3">
                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-[var(--bg-elevated)] text-[var(--text-dim)]">11 smells</span>
                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-[var(--bg-elevated)] text-[var(--text-dim)]">Tree-sitter / Regex</span>
                  </div>
                </div>
                <Button
                  variant="default"
                  size="sm"
                  className="mt-4 w-full gap-2"
                  onClick={() => handleStartSampleScan("legacy_cart_js", "Legacy Cart Module (JavaScript)")}
                >
                  Scan Legacy Cart
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Tab 2: Upload ZIP */}
        <TabsContent value="zip" className="mt-6 space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Upload Project ZIP</CardTitle>
              <CardDescription>
                Upload an archive up to 50 MB. Binaries, node_modules, and virtualenvs are automatically skipped.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <label className="text-xs font-medium text-[var(--text-muted)] block mb-1">
                  Project Name (Optional)
                </label>
                <input
                  type="text"
                  placeholder="e.g. My Legacy Billing Service"
                  value={projectName}
                  onChange={(e) => setProjectName(e.target.value)}
                  className="w-full px-3 py-2 rounded-app-sm border border-token bg-[var(--bg-surface)] text-sm text-[var(--text-primary)] focus:outline-none focus:border-[var(--brand-indigo)]"
                />
              </div>

              <input
                type="file"
                ref={fileInputRef}
                accept=".zip"
                className="hidden"
                onChange={(e) => {
                  if (e.target.files && e.target.files[0]) {
                    setSelectedFile(e.target.files[0])
                  }
                }}
              />

              <div
                onClick={() => fileInputRef.current?.click()}
                className="border-2 border-dashed border-token rounded-app p-8 text-center hover:border-[var(--brand-indigo)] transition-colors cursor-pointer bg-[var(--bg-surface)]"
              >
                <Upload className="h-10 w-10 text-[var(--text-dim)] mx-auto mb-3" />
                <p className="text-sm font-semibold text-[var(--text-primary)]">
                  {selectedFile ? selectedFile.name : "Click to select or drag and drop a ZIP archive"}
                </p>
                <p className="text-xs text-[var(--text-dim)] mt-1">
                  {selectedFile ? `${(selectedFile.size / 1024 / 1024).toFixed(2)} MB` : "ZIP archives up to 50 MB with Python or JS/TS code"}
                </p>
              </div>

              <Button
                variant="default"
                disabled={!selectedFile}
                onClick={handleZipUpload}
                className="w-full gap-2"
              >
                Start ZIP Analysis
                <ArrowRight className="h-4 w-4" />
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Tab 3: GitHub URL */}
        <TabsContent value="github" className="mt-6 space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Public GitHub Repository</CardTitle>
              <CardDescription>
                Shallow clones depth 1. No repository scripts or build commands are ever executed.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <label className="text-xs font-medium text-[var(--text-muted)] block mb-1">
                  Project Label
                </label>
                <input
                  type="text"
                  placeholder="e.g. Open Source Audited Microservice"
                  value={projectName}
                  onChange={(e) => setProjectName(e.target.value)}
                  className="w-full px-3 py-2 rounded-app-sm border border-token bg-[var(--bg-surface)] text-sm text-[var(--text-primary)] focus:outline-none focus:border-[var(--brand-indigo)]"
                />
              </div>

              <div>
                <label className="text-xs font-medium text-[var(--text-muted)] block mb-1">
                  Repository URL
                </label>
                <input
                  type="text"
                  placeholder="https://github.com/owner/repository"
                  value={githubUrl}
                  onChange={(e) => setGithubUrl(e.target.value)}
                  className="w-full px-3 py-2 rounded-app-sm border border-token bg-[var(--bg-surface)] text-sm text-[var(--text-primary)] font-mono focus:outline-none focus:border-[var(--brand-indigo)]"
                />
              </div>

              <div className="flex items-center gap-2 text-xs text-[var(--text-dim)]">
                <ShieldCheck className="h-4 w-4 text-[var(--brand-teal)]" />
                <span>Sanitized git clone: depth 1, timeout 60s, sandbox isolation.</span>
              </div>

              <Button
                variant="default"
                disabled={!githubUrl.trim()}
                onClick={handleGithubClone}
                className="w-full gap-2"
              >
                Clone and Scan Repository
                <ArrowRight className="h-4 w-4" />
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Tab 4: Quick Snippet */}
        <TabsContent value="snippet" className="mt-6 space-y-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle className="text-lg">Quick Snippet Scan</CardTitle>
                <CardDescription>
                  Instant single-snippet inspection without creating a persistent project.
                </CardDescription>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  size="sm"
                  variant={snippetLang === "python" ? "default" : "ghost"}
                  onClick={() => setSnippetLang("python")}
                >
                  Python
                </Button>
                <Button
                  size="sm"
                  variant={snippetLang === "javascript" ? "default" : "ghost"}
                  onClick={() => setSnippetLang("javascript")}
                >
                  JavaScript
                </Button>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <textarea
                rows={12}
                value={snippetCode}
                onChange={(e) => setSnippetCode(e.target.value)}
                className="w-full font-mono text-xs p-4 rounded-app border border-token bg-[var(--bg-surface)] text-[var(--text-primary)] focus:outline-none focus:border-[var(--brand-indigo)] leading-relaxed"
                spellCheck={false}
              />
              <Button
                variant="default"
                onClick={handleQuickScan}
                className="w-full gap-2"
              >
                Analyze Snippet Instantly
                <Zap className="h-4 w-4" />
              </Button>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}
