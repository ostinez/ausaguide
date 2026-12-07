import type React from "react"
import { cn } from "@/lib/utils"

export interface StatCardProps {
  icon: React.ElementType
  label: string
  value: string
  accent?: boolean
  subtitle?: string
  className?: string
}

/**
 * Standard Design System metric card with clean white surface,
 * soft shadow, rounded-3xl corners, and 8px spacing grid.
 */
export function StatCard({
  icon: Icon,
  label,
  value,
  accent = false,
  subtitle,
  className,
}: StatCardProps) {
  return (
    <div
      className={cn(
        "w-full bg-white dark:bg-slate-900 rounded-3xl p-6 shadow-[0_1px_3px_rgba(0,0,0,0.02),0_4px_12px_rgba(0,0,0,0.04),0_12px_24px_rgba(0,0,0,0.04)] border border-black/5 dark:border-white/10 transition-all duration-200 ease-strong-out hover:-translate-y-0.5",
        className
      )}
    >
      <div className="flex items-center gap-4">
        <div
          className={cn(
            "flex size-12 shrink-0 items-center justify-center rounded-xl",
            accent
              ? "bg-[#F4A261]/15 text-[#d97d34] dark:text-[#F4A261]"
              : "bg-[#0D6F73]/10 dark:bg-teal-500/15 text-[#0D6F73] dark:text-teal-400"
          )}
        >
          <Icon className="size-5" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 truncate">
            {label}
          </p>
          <p className="text-2xl sm:text-3xl font-black tabular-nums tracking-tight text-slate-900 dark:text-white mt-1 truncate">
            {value}
          </p>
          {subtitle && (
            <p className="text-[11px] font-medium text-[#0D6F73] dark:text-teal-400 mt-0.5 truncate">
              {subtitle}
            </p>
          )}
        </div>
      </div>
    </div>
  )
}
