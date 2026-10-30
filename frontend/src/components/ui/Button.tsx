import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "@/lib/utils"

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-app text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-indigo)] disabled:pointer-events-none disabled:opacity-50 cursor-pointer",
  {
    variants: {
      variant: {
        default:
          "bg-brand-gradient text-white shadow-soft hover:opacity-95 active:scale-[0.98]",
        secondary:
          "bg-[var(--bg-elevated)] text-[var(--text-primary)] border border-token hover:bg-[var(--border-color)]",
        outline:
          "border border-token bg-transparent hover:bg-[var(--bg-elevated)] text-[var(--text-primary)]",
        ghost:
          "text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]",
        destructive:
          "bg-[var(--severity-critical)] text-white hover:opacity-90",
        glass:
          "bg-glass border border-glass text-[var(--text-primary)] shadow-glass hover:bg-[var(--bg-elevated)]",
      },
      size: {
        default: "h-10 px-4 py-2",
        sm: "h-8 rounded-app-sm px-3 text-xs",
        lg: "h-12 rounded-app-lg px-6 text-base",
        icon: "h-9 w-9 p-0",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  loading?: boolean
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, loading, children, disabled, ...props }, ref) => {
    return (
      <button
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        disabled={disabled || loading}
        {...props}
      >
        {loading && (
          <svg
            className="animate-spin -ml-1 mr-2 h-4 w-4 text-current"
            xmlns="http://www.w3.org/2000/svg"
            fill="none"
            viewBox="0 0 24 24"
          >
            <circle
              className="opacity-25"
              cx="12"
              cy="12"
              r="10"
              stroke="currentColor"
              strokeWidth="4"
            ></circle>
            <path
              className="opacity-75"
              fill="currentColor"
              d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
            ></path>
          </svg>
        )}
        {children}
      </button>
    )
  }
)
Button.displayName = "Button"
