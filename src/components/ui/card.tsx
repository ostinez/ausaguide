import * as React from "react"
import { cn } from "@/lib/utils"

interface CardProps extends React.ComponentProps<"div"> {
 hoverable?: boolean
 variant?: "dark" | "beige"
}

function Card({ className, hoverable = true, variant = "dark", ...props }: CardProps) {
 return (
 <div
 data-slot="card"
 className={cn(
 "flex flex-col gap-4 rounded-3xl border border-black/5 dark:border-white/10 p-6 transition-all duration-300 ease-strong-out",
 variant === "beige" ? "bg-[#FAF9F6] dark:bg-slate-950 text-slate-900 dark:text-white" : "bg-white dark:bg-slate-900 shadow-[0_1px_3px_rgba(0,0,0,0.02),0_4px_12px_rgba(0,0,0,0.04),0_12px_24px_rgba(0,0,0,0.04)] text-slate-900 dark:text-white",
 hoverable && "hover:shadow-md hover:-translate-y-1",
 className
 )}
 {...props}
 />
 )
}

function CardHeader({ className, ...props }: React.ComponentProps<"div">) {
 return (
 <div
 data-slot="card-header"
 className={cn(
 "flex flex-col gap-1.5",
 className
 )}
 {...props}
 />
 )
}

function CardTitle({ className, ...props }: React.ComponentProps<"div">) {
 return (
 <div
 data-slot="card-title"
 className={cn("leading-none font-semibold text-lg text-foreground", className)}
 {...props}
 />
 )
}

function CardDescription({ className, ...props }: React.ComponentProps<"div">) {
 return (
 <div
 data-slot="card-description"
 className={cn("text-xs text-muted-foreground", className)}
 {...props}
 />
 )
}

function CardAction({ className, ...props }: React.ComponentProps<"div">) {
 return (
 <div
 data-slot="card-action"
 className={className}
 {...props}
 />
 )
}

function CardContent({ className, ...props }: React.ComponentProps<"div">) {
 return (
 <div
 data-slot="card-content"
 className={cn("pt-0", className)}
 {...props}
 />
 )
}

function CardFooter({ className, ...props }: React.ComponentProps<"div">) {
 return (
 <div
 data-slot="card-footer"
 className={cn("flex items-center pt-4", className)}
 {...props}
 />
 )
}

export {
 Card,
 CardHeader,
 CardFooter,
 CardTitle,
 CardAction,
 CardDescription,
 CardContent,
}
export type { CardProps }
