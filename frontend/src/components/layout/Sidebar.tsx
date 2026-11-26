import { NavLink } from "react-router-dom"
import {
  LayoutDashboard,
  PlusCircle,
  FileSearch,
  History,
  BookOpen,
  Settings,
  ShieldCheck,
  Cpu,
  Layers,
  ChevronLeft,
  ChevronRight
} from "lucide-react"
import { cn } from "@/lib/utils"

interface SidebarProps {
  collapsed: boolean
  onToggleCollapse: () => void
}

export function Sidebar({ collapsed, onToggleCollapse }: SidebarProps) {
  const navItems = [
    { label: "Dashboard", icon: LayoutDashboard, to: "/app", end: true },
    { label: "New Scan", icon: PlusCircle, to: "/app/new" },
    { label: "Analysis Runs", icon: FileSearch, to: "/app/runs/run-101" },
    { label: "Run History", icon: History, to: "/app/projects/proj-1/history" },
    { label: "Learn Center", icon: BookOpen, to: "/app/learn" },
    { label: "Audit Log", icon: ShieldCheck, to: "/app/audit" },
    { label: "Architecture", icon: Cpu, to: "/architecture" },
    { label: "Settings", icon: Settings, to: "/app/settings" },
  ]

  return (
    <aside
      className={cn(
        "relative flex flex-col border-r border-token bg-[var(--bg-surface)] transition-all duration-300 z-30",
        collapsed ? "w-16" : "w-64"
      )}
    >
      {/* Brand Header */}
      <div className="flex h-16 items-center justify-between px-4 border-b border-token">
        <NavLink to="/" className="flex items-center gap-2.5 overflow-hidden">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-app-sm bg-brand-gradient text-white font-bold shadow-soft">
            <Layers className="h-5 w-5" />
          </div>
          {!collapsed && (
            <div className="flex flex-col">
              <span className="font-bold text-base tracking-tight gradient-brand-text">
                RefactorMind
              </span>
              <span className="text-[10px] text-[var(--text-muted)] -mt-1 font-mono">
                AI • Legacy Shield
              </span>
            </div>
          )}
        </NavLink>
      </div>

      {/* Nav List */}
      <nav className="flex-1 space-y-1.5 p-3 overflow-y-auto">
        {navItems.map((item) => {
          const Icon = item.icon
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                cn(
                  "flex items-center gap-3 rounded-app-sm px-3 py-2.5 text-sm font-medium transition-colors cursor-pointer",
                  isActive
                    ? "bg-[var(--brand-glow)] text-[var(--brand-indigo)] font-semibold border border-[var(--brand-indigo)]/30"
                    : "text-[var(--text-muted)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
                )
              }
              title={collapsed ? item.label : undefined}
            >
              <Icon className="h-5 w-5 shrink-0" />
              {!collapsed && <span>{item.label}</span>}
            </NavLink>
          )
        })}
      </nav>

      {/* Footer Info & Collapse Toggle */}
      <div className="p-3 border-t border-token flex items-center justify-between">
        {!collapsed && (
          <div className="text-xs text-[var(--text-dim)]">
            <p className="font-semibold text-[var(--text-muted)]">Phase 1 Demo</p>
            <p>Review-First Engine</p>
          </div>
        )}
        <button
          onClick={onToggleCollapse}
          className="p-1.5 rounded-app-sm hover:bg-[var(--bg-elevated)] text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors cursor-pointer ml-auto"
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
        >
          {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
        </button>
      </div>
    </aside>
  )
}
