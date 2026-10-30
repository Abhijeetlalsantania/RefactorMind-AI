import { useState, useEffect } from "react"
import { Outlet } from "react-router-dom"
import { Sidebar } from "./Sidebar"
import { Topbar } from "./Topbar"
import { CommandPalette } from "./CommandPalette"
import { Drawer, DrawerContent } from "@/components/ui/Drawer"
import { useMediaQuery } from "@/hooks/useMediaQuery"
import { cn } from "@/lib/utils"

export function AppShell() {
  const isMobile = useMediaQuery("(max-width: 768px)")
  const [collapsed, setCollapsed] = useState(false)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false)
  const [presentationMode, setPresentationMode] = useState(false)

  // Listen for 'P' key to toggle Presentation Mode
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (
        (e.key === "p" || e.key === "P") &&
        !["INPUT", "TEXTAREA"].includes((e.target as HTMLElement)?.tagName)
      ) {
        setPresentationMode(prev => !prev)
      }
    }
    window.addEventListener("keydown", handleKeyDown)
    return () => window.removeEventListener("keydown", handleKeyDown)
  }, [])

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
          onToggleCollapse={() => setCollapsed(prev => !prev)}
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
            onTogglePresentationMode={() => setPresentationMode(prev => !prev)}
          />
        )}

        <main className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8">
          <Outlet />
        </main>
      </div>

      {/* Global Command Palette */}
      <CommandPalette
        open={commandPaletteOpen}
        onOpenChange={setCommandPaletteOpen}
      />
    </div>
  )
}
