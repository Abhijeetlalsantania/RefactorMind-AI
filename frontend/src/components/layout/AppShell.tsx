import { useState, useEffect } from "react"
import { Outlet, useNavigate } from "react-router-dom"
import { Sidebar } from "./Sidebar"
import { Topbar } from "./Topbar"
import { CommandPalette } from "./CommandPalette"
import { OnboardingTour } from "./OnboardingTour"
import { KeyboardShortcutsModal } from "./KeyboardShortcutsModal"
import { Drawer, DrawerContent } from "@/components/ui/Drawer"
import { useMediaQuery } from "@/hooks/useMediaQuery"
import { cn } from "@/lib/utils"

export function AppShell() {
  const navigate = useNavigate()
  const isMobile = useMediaQuery("(max-width: 768px)")
  const [collapsed, setCollapsed] = useState(false)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false)
  const [presentationMode, setPresentationMode] = useState(false)
  const [tourOpen, setTourOpen] = useState(false)
  const [shortcutsOpen, setShortcutsOpen] = useState(false)

  // Listen for global keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Ignore if active element is input or textarea
      const target = e.target as HTMLElement
      if (["INPUT", "TEXTAREA", "SELECT"].includes(target?.tagName) || target?.isContentEditable) {
        return
      }

      // 'P' -> Toggle presentation mode
      if (e.key === "p" || e.key === "P") {
        setPresentationMode((prev) => !prev)
      }

      // '?' -> Toggle shortcuts modal
      if (e.key === "?" || (e.key === "/" && e.shiftKey)) {
        e.preventDefault()
        setShortcutsOpen((prev) => !prev)
      }

      // Direct page navigation hotkeys (without modifiers)
      if (!e.metaKey && !e.ctrlKey && !e.altKey) {
        if (e.key === "d" || e.key === "D") {
          navigate("/app")
        } else if (e.key === "n" || e.key === "N") {
          navigate("/app/new")
        } else if (e.key === "l" || e.key === "L") {
          navigate("/app/learn")
        } else if (e.key === "a" || e.key === "A") {
          navigate("/app/audit")
        } else if (e.key === "s" || e.key === "S") {
          navigate("/app/settings")
        }
      }
    }

    window.addEventListener("keydown", handleKeyDown)
    return () => window.removeEventListener("keydown", handleKeyDown)
  }, [navigate])

  return (
    <div
      className={cn(
        "flex h-screen w-screen overflow-hidden bg-app",
        presentationMode && "text-base [&_h1]:text-3xl [&_h2]:text-2xl"
      )}
    >
      {/* Desktop Sidebar */}
      {!isMobile && !presentationMode && (
        <Sidebar
          collapsed={collapsed}
          onToggleCollapse={() => setCollapsed((prev) => !prev)}
        />
      )}

      {/* Mobile Sidebar in Drawer */}
      {isMobile && (
        <Drawer open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
          <DrawerContent side="left" className="p-0 max-w-xs">
            <Sidebar
              collapsed={false}
              onToggleCollapse={() => setMobileMenuOpen(false)}
            />
          </DrawerContent>
        </Drawer>
      )}

      {/* Main Content Area */}
      <div className="flex flex-col flex-1 min-w-0 overflow-hidden">
        {!presentationMode && (
          <Topbar
            onOpenCommandPalette={() => setCommandPaletteOpen(true)}
            onToggleMobileMenu={isMobile ? () => setMobileMenuOpen(true) : undefined}
            isPresentationMode={presentationMode}
            onTogglePresentationMode={() => setPresentationMode((prev) => !prev)}
            onOpenTour={() => setTourOpen(true)}
            onOpenShortcuts={() => setShortcutsOpen(true)}
          />
        )}

        <main className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8">
          <Outlet />
        </main>
      </div>

      {/* Global Modals */}
      <CommandPalette
        open={commandPaletteOpen}
        onOpenChange={setCommandPaletteOpen}
      />

      <OnboardingTour
        forceOpen={tourOpen}
        onClose={() => setTourOpen(false)}
      />

      <KeyboardShortcutsModal
        open={shortcutsOpen}
        onClose={() => setShortcutsOpen(false)}
      />
    </div>
  )
}
