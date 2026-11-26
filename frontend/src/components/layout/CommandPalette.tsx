import * as React from "react"
import { useNavigate } from "react-router-dom"
import { Search, LayoutDashboard, FileCode2, BookOpen, Settings, ShieldAlert, Cpu } from "lucide-react"
import * as DialogPrimitive from "@radix-ui/react-dialog"
import { cn } from "@/lib/utils"

interface CommandPaletteProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function CommandPalette({ open, onOpenChange }: CommandPaletteProps) {
  const navigate = useNavigate()
  const [query, setQuery] = React.useState("")

  React.useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.key === "k" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault()
        onOpenChange(!open)
      }
    }
    document.addEventListener("keydown", down)
    return () => document.removeEventListener("keydown", down)
  }, [open, onOpenChange])

  const items = [
    { label: "Dashboard", icon: LayoutDashboard, path: "/app", category: "Navigation" },
    { label: "New Code Scan", icon: FileCode2, path: "/app/new", category: "Actions" },
    { label: "Active Findings (legacy-shop)", icon: FileCode2, path: "/app/runs/run-101", category: "Results" },
    { label: "Code Health Run History & Trends", icon: BookOpen, path: "/app/projects/proj-1/history", category: "History" },
    { label: "Learn Center (Anti-Patterns & Pedagogy)", icon: BookOpen, path: "/app/learn", category: "Resources" },
    { label: "Audit & Decisions Log", icon: ShieldAlert, path: "/app/audit", category: "System" },
    { label: "Settings & AI Provider", icon: Settings, path: "/app/settings", category: "System" },
    { label: "Architecture Viva Pipeline", icon: Cpu, path: "/architecture", category: "Resources" },
  ]

  const filtered = items.filter(i =>
    i.label.toLowerCase().includes(query.toLowerCase()) ||
    i.category.toLowerCase().includes(query.toLowerCase())
  )

  const handleSelect = (path: string) => {
    onOpenChange(false)
    navigate(path)
  }

  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm animate-in fade-in-0" />
        <DialogPrimitive.Content className="fixed left-[50%] top-[25%] z-50 w-full max-w-xl translate-x-[-50%] rounded-app border border-token bg-[var(--bg-surface)] shadow-glass p-0 overflow-hidden animate-in fade-in-0 zoom-in-95">
          <div className="flex items-center px-4 border-b border-token">
            <Search className="h-5 w-5 text-[var(--text-muted)] mr-3" />
            <input
              value={query}
              onChange={e => setQuery(e.target.value)}
              placeholder="Type a command, page, or search finding... (ESC to close)"
              className="h-12 w-full bg-transparent text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none font-sans"
              autoFocus
            />
          </div>

          <div className="max-h-80 overflow-y-auto p-2">
            {filtered.length === 0 ? (
              <div className="py-6 text-center text-sm text-[var(--text-muted)]">
                No matching results found.
              </div>
            ) : (
              <div className="space-y-1">
                {filtered.map(item => {
                  const Icon = item.icon
                  return (
                    <button
                      key={item.path}
                      onClick={() => handleSelect(item.path)}
                      className="w-full flex items-center justify-between px-3 py-2.5 rounded-app-sm text-sm text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] transition-colors cursor-pointer text-left"
                    >
                      <div className="flex items-center gap-3">
                        <Icon className="h-4 w-4 text-[var(--brand-indigo)]" />
                        <span>{item.label}</span>
                      </div>
                      <span className="text-xs text-[var(--text-dim)] uppercase tracking-wider font-mono">
                        {item.category}
                      </span>
                    </button>
                  )
                })}
              </div>
            )}
          </div>
          <div className="px-4 py-2 border-t border-subtle bg-[var(--bg-elevated)]/50 flex justify-between items-center text-xs text-[var(--text-dim)]">
            <span>Use ↑↓ to navigate</span>
            <span>RefactorMind Quick Launcher</span>
          </div>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  )
}
