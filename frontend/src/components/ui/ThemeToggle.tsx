import { Moon, Sun } from "lucide-react"
import { useTheme } from "@/hooks/useTheme"
import { Button } from "./Button"
import { SimpleTooltip } from "./Tooltip"

export function ThemeToggle() {
  const { theme, toggleTheme } = useTheme()

  return (
    <SimpleTooltip content={`Switch to ${theme === "dark" ? "light" : "dark"} mode`}>
      <Button
        variant="ghost"
        size="icon"
        onClick={toggleTheme}
        aria-label="Toggle theme"
        className="rounded-full h-9 w-9 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
      >
        {theme === "dark" ? (
          <Sun className="h-4 w-4 text-[var(--brand-teal)]" />
        ) : (
          <Moon className="h-4 w-4 text-[var(--brand-indigo)]" />
        )}
      </Button>
    </SimpleTooltip>
  )
}
