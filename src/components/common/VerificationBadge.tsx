import { BadgeCheck } from "lucide-react"
import { cn } from "@/lib/utils"

export type HostStatus = "none" | "local_host" | "certified_guide"

export interface VerificationBadgeProps {
  status?: HostStatus | string | null
  className?: string
  size?: "sm" | "md" | "lg"
}

const SIZE_CLASSES = {
  sm: "size-3.5",
  md: "size-4",
  lg: "size-6",
} as const

/**
 * Displays the AusaGuide host trust badge based on profiles.host_status:
 * - 'certified_guide' -> Blue checkmark ("TRA Certified Guide")
 * - 'local_host'      -> Slate/gray checkmark ("Local Host (Virtual Only)")
 * - 'none' / missing  -> null
 */
export function VerificationBadge({
  status,
  className,
  size = "md",
}: VerificationBadgeProps) {
  if (status === "certified_guide") {
    return (
      <span
        title="TRA Certified Guide"
        aria-label="TRA Certified Guide"
        className="inline-flex items-center shrink-0"
      >
        <BadgeCheck
          className={cn(SIZE_CLASSES[size], "text-blue-500 fill-blue-500/15", className)}
        />
      </span>
    )
  }

  if (status === "local_host") {
    return (
      <span
        title="Local Host (Virtual Only)"
        aria-label="Local Host (Virtual Only)"
        className="inline-flex items-center shrink-0"
      >
        <BadgeCheck
          className={cn(SIZE_CLASSES[size], "text-slate-400 dark:text-slate-300", className)}
        />
      </span>
    )
  }

  return null
}

export default VerificationBadge
