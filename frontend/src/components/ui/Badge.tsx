import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "@/lib/utils"

const badgeVariants = cva(
  "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium transition-colors border",
  {
    variants: {
      variant: {
        default:
          "bg-[var(--bg-elevated)] border-token text-[var(--text-primary)]",
        brand:
          "bg-[var(--brand-glow)] border-[var(--brand-indigo)] text-[var(--brand-indigo)]",
        outline:
          "border-token text-[var(--text-muted)]",
        success:
          "bg-[var(--semantic-success-bg)] border-[var(--semantic-success-border)] text-[var(--semantic-success)]",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
)

export interface BadgeProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return <div className={cn(badgeVariants({ variant }), className)} {...props} />
}
