import * as React from "react"
import { cn } from "@/lib/utils"

export interface InputProps extends React.ComponentProps<"input"> {
 error?: boolean
}

function Input({ className, type, error, ...props }: InputProps) {
 return (
 <input
 type={type}
 data-slot="input"
 className={cn(
 "min-h-[48px] w-full min-w-0 rounded-2xl border bg-[#FAF9F6] px-4 py-2.5 text-sm text-slate-900 transition-[color,box-shadow] outline-none placeholder:text-slate-400 disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50",
 "focus-visible:border-[#0D6F73] focus-visible:ring-[3px] focus-visible:ring-[#0D6F73]/20",
 error ? "border-destructive focus-visible:border-destructive focus-visible:ring-destructive/20" : "border-slate-200",
 className
 )}
 {...props}
 />
 )
}

export { Input }
