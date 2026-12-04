import { cn } from "@/lib/utils"
import type { Severity } from "@/lib/api-client"

interface SeverityBadgeProps {
  severity: Severity
  className?: string
  showDot?: boolean
}

export function SeverityBadge({ severity, className, showDot = true }: SeverityBadgeProps) {
  const styles: Record<Severity, { bg: string; text: string; border: string; dot: string; label: string }> = {
    critical: {
      bg: "bg-[var(--severity-critical-bg)]",
      text: "text-[var(--severity-critical)]",
      border: "border-[var(--severity-critical-border)]",
      dot: "bg-[var(--severity-critical)]",
      label: "Critical"
    },
    high: {
      bg: "bg-[var(--severity-high-bg)]",
      text: "text-[var(--severity-high)]",
      border: "border-[var(--severity-high-border)]",
      dot: "bg-[var(--severity-high)]",
      label: "High"
    },
    medium: {
      bg: "bg-[var(--severity-medium-bg)]",
      text: "text-[var(--severity-medium)]",
      border: "border-[var(--severity-medium-border)]",
      dot: "bg-[var(--severity-medium)]",
      label: "Medium"
    },
    low: {
      bg: "bg-[var(--severity-low-bg)]",
      text: "text-[var(--severity-low)]",
      border: "border-[var(--severity-low-border)]",
      dot: "bg-[var(--severity-low)]",
      label: "Low"
    },
    info: {
      bg: "bg-[var(--severity-info-bg)]",
      text: "text-[var(--severity-info)]",
      border: "border-[var(--severity-info-border)]",
      dot: "bg-[var(--severity-info)]",
      label: "Info"
    }
  }

  const s = styles[severity] || styles.info

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold uppercase tracking-wider border",
        s.bg,
        s.text,
        s.border,
        className
      )}
    >
      {showDot && <span className={cn("w-1.5 h-1.5 rounded-full animate-pulse", s.dot)} />}
      {s.label}
    </span>
  )
}
