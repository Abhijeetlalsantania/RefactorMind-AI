import { motion } from "framer-motion"
import { useReducedMotion } from "@/hooks/useReducedMotion"
import { cn } from "@/lib/utils"

interface ScoreRingProps {
  score: number // 0 - 100
  grade: "A" | "B" | "C" | "D" | "F"
  size?: number
  strokeWidth?: number
  className?: string
  showGrade?: boolean
}

export function ScoreRing({
  score,
  grade,
  size = 120,
  strokeWidth = 10,
  className,
  showGrade = true,
}: ScoreRingProps) {
  const prefersReduced = useReducedMotion()
  const radius = (size - strokeWidth) / 2
  const circumference = 2 * Math.PI * radius
  const clampedScore = Math.max(0, Math.min(100, score))
  const strokeDashoffset = circumference - (clampedScore / 100) * circumference

  // Color mapping based on score
  const getColor = (s: number) => {
    if (s >= 80) return "var(--semantic-success)"
    if (s >= 65) return "var(--severity-low)"
    if (s >= 50) return "var(--severity-medium)"
    if (s >= 35) return "var(--severity-high)"
    return "var(--severity-critical)"
  }

  const ringColor = getColor(clampedScore)

  return (
    <div
      className={cn("relative inline-flex items-center justify-center", className)}
      style={{ width: size, height: size }}
    >
      <svg width={size} height={size} className="transform -rotate-90">
        {/* Background track */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke="var(--border-color)"
          strokeWidth={strokeWidth}
          fill="transparent"
          className="opacity-40"
        />
        {/* Progress arc */}
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={ringColor}
          strokeWidth={strokeWidth}
          strokeDasharray={circumference}
          strokeLinecap="round"
          fill="transparent"
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset }}
          transition={{ duration: prefersReduced ? 0 : 1.2, ease: "easeOut" }}
        />
      </svg>

      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="text-2xl font-bold tracking-tight text-[var(--text-primary)]">
          {score}
        </span>
        {showGrade && (
          <span
            className="text-xs font-semibold uppercase px-1.5 py-0.5 rounded"
            style={{ color: ringColor }}
          >
            Grade {grade}
          </span>
        )}
      </div>
    </div>
  )
}
