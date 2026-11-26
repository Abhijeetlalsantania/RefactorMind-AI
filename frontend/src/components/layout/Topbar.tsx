import { Menu, Search, Sparkles, Terminal, Keyboard, HelpCircle } from "lucide-react"
import { ThemeToggle } from "@/components/ui/ThemeToggle"
import { Button } from "@/components/ui/Button"
import { SimpleTooltip } from "@/components/ui/Tooltip"

interface TopbarProps {
  onOpenCommandPalette: () => void
  onToggleMobileMenu?: () => void
  isPresentationMode?: boolean
  onTogglePresentationMode?: () => void
  onOpenTour?: () => void
  onOpenShortcuts?: () => void
}

export function Topbar({
  onOpenCommandPalette,
  onToggleMobileMenu,
  isPresentationMode,
  onTogglePresentationMode,
  onOpenTour,
  onOpenShortcuts,
}: TopbarProps) {
  return (
    <header className="h-16 border-b border-token bg-[var(--bg-surface)] px-4 sm:px-6 flex items-center justify-between z-20">
      {/* Left Area: Mobile menu & Quick search trigger */}
      <div className="flex items-center gap-3">
        {onToggleMobileMenu && (
          <Button
            variant="ghost"
            size="icon"
            className="md:hidden"
            onClick={onToggleMobileMenu}
            aria-label="Open navigation menu"
          >
            <Menu className="h-5 w-5" />
          </Button>
        )}

        <button
          onClick={onOpenCommandPalette}
          className="flex items-center gap-2 px-3 py-1.5 rounded-app-sm bg-[var(--bg-elevated)] border border-token text-xs text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:border-[var(--brand-indigo)]/50 transition-all cursor-pointer w-48 sm:w-72"
        >
          <Search className="h-3.5 w-3.5 text-[var(--text-dim)]" />
          <span className="truncate">Search findings, code...</span>
          <kbd className="ml-auto hidden sm:inline-flex items-center gap-0.5 rounded border border-subtle bg-[var(--bg-surface)] px-1.5 py-0.5 text-[10px] font-mono text-[var(--text-dim)]">
            Ctrl K
          </kbd>
        </button>
      </div>

      {/* Right Area: Status badges, Presentation Mode & Theme Toggle */}
      <div className="flex items-center gap-2">
        {/* Onboarding Tour Trigger */}
        {onOpenTour && (
          <SimpleTooltip content="Restart Product Tour & Feature Overview">
            <Button
              variant="ghost"
              size="sm"
              onClick={onOpenTour}
              className="text-xs h-8 px-2 text-[var(--text-muted)] hover:text-[var(--brand-indigo)]"
            >
              <Sparkles className="h-3.5 w-3.5 mr-1 text-[var(--brand-indigo)]" />
              <span className="hidden md:inline">Tour</span>
            </Button>
          </SimpleTooltip>
        )}

        {/* Keyboard Shortcuts Trigger */}
        {onOpenShortcuts && (
          <SimpleTooltip content="Keyboard Shortcuts (?)">
            <Button
              variant="ghost"
              size="sm"
              onClick={onOpenShortcuts}
              className="text-xs h-8 px-2 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
              aria-label="Keyboard Shortcuts"
            >
              <Keyboard className="h-3.5 w-3.5" />
            </Button>
          </SimpleTooltip>
        )}

        {/* Presentation Mode button (press P) */}
        {onTogglePresentationMode && (
          <SimpleTooltip content="Toggle Presentation Mode (Larger fonts, hidden chrome for viva / demo)">
            <Button
              variant={isPresentationMode ? "default" : "outline"}
              size="sm"
              onClick={onTogglePresentationMode}
              className="text-xs h-8 hidden sm:inline-flex"
            >
              <Terminal className="h-3.5 w-3.5 mr-1" />
              {isPresentationMode ? "Exit Present" : "Present (P)"}
            </Button>
          </SimpleTooltip>
        )}

        <ThemeToggle />
      </div>
    </header>
  )
}
