import { useEffect } from "react"
import { Keyboard, X, Terminal, Search, LayoutDashboard, FileCode2, BookOpen, ShieldCheck, Settings } from "lucide-react"
import { Card } from "@/components/ui/Card"
import { Button } from "@/components/ui/Button"

interface KeyboardShortcutsModalProps {
  open: boolean
  onClose: () => void
}

const SHORTCUTS = [
  { key: "P", desc: "Toggle Presentation Mode (larger typography for viva)", icon: Terminal },
  { key: "Ctrl + K / Cmd + K", desc: "Open Command Palette & fast navigation", icon: Search },
  { key: "?", desc: "Show this Keyboard Shortcuts help sheet", icon: Keyboard },
  { key: "D", desc: "Navigate to Main Dashboard", icon: LayoutDashboard },
  { key: "N", desc: "Start New Code Scan", icon: FileCode2 },
  { key: "L", desc: "Open Anti-Pattern Knowledge Base", icon: BookOpen },
  { key: "A", desc: "Open Security & Decision Audit Log", icon: ShieldCheck },
  { key: "S", desc: "Open Engine & Provider Settings", icon: Settings },
  { key: "Esc", desc: "Close open modal or drawer", icon: X },
]

export function KeyboardShortcutsModal({ open, onClose }: KeyboardShortcutsModalProps) {
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && open) {
        onClose()
      }
    }
    window.addEventListener("keydown", handleKeyDown)
    return () => window.removeEventListener("keydown", handleKeyDown)
  }, [open, onClose])

  if (!open) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-in fade-in-0">
      <Card glass className="max-w-md w-full p-6 relative shadow-glass border-token space-y-4 animate-in zoom-in-95">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-[var(--text-dim)] hover:text-[var(--text-primary)] cursor-pointer p-1"
          aria-label="Close shortcuts"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="flex items-center gap-2.5 border-b border-token pb-3">
          <div className="h-8 w-8 rounded-full bg-[var(--brand-glow)] text-[var(--brand-indigo)] flex items-center justify-center">
            <Keyboard className="h-4 w-4" />
          </div>
          <div>
            <h3 className="text-base font-bold text-[var(--text-primary)]">
              Keyboard Shortcuts
            </h3>
            <p className="text-xs text-[var(--text-muted)]">
              RefactorMind AI quick hotkeys
            </p>
          </div>
        </div>

        <div className="space-y-2 max-h-80 overflow-y-auto">
          {SHORTCUTS.map((item) => {
            const Icon = item.icon
            return (
              <div
                key={item.key}
                className="flex items-center justify-between p-2 rounded-app-sm bg-[var(--bg-elevated)] border border-token text-xs"
              >
                <div className="flex items-center gap-2 text-[var(--text-muted)]">
                  <Icon className="h-3.5 w-3.5 text-[var(--brand-indigo)]" />
                  <span>{item.desc}</span>
                </div>
                <kbd className="px-2 py-0.5 rounded bg-[var(--bg-surface)] border border-token text-[11px] font-mono font-bold text-[var(--text-primary)] shadow-sm">
                  {item.key}
                </kbd>
              </div>
            )
          })}
        </div>

        <div className="pt-2 border-t border-token flex justify-end">
          <Button variant="default" size="sm" onClick={onClose} className="text-xs">
            Got it
          </Button>
        </div>
      </Card>
    </div>
  )
}
