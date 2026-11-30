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
 * Option C (Airbnb-inspired) metric card with warm cream surface,
 * soft teal shadow, and rounded-3xl corners.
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
        "w-full rounded-3xl border border-[#0D6F73]/12 bg-[#FAF9F6] p-5 shadow-[0_10px_30px_-10px_rgba(13,111,115,0.12)] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_16px_36px_-12px_rgba(13,111,115,0.18)]",
        className
      )}
    >
      <div className="flex items-center gap-4">
        <div
          className={cn(
            "flex size-12 shrink-0 items-center justify-center rounded-2xl shadow-xs",
            accent
              ? "bg-[#F4A261]/15 text-[#d97d34]"
              : "bg-[#0D6F73]/10 text-[#0D6F73]"
          )}
        >
          <Icon className="size-5" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-2xl font-extrabold tracking-tight text-slate-900 truncate">
            {value}
          </p>
          <p className="text-xs font-semibold text-slate-500 mt-0.5 truncate">
            {label}
          </p>
          {subtitle && (
            <p className="text-[11px] font-medium text-[#0D6F73] mt-0.5 truncate">
              {subtitle}
            </p>
          )}
        </div>
      </div>
    </div>
  )
}
