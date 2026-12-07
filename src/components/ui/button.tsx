import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { Slot } from "radix-ui"
import { Spinner } from "@/components/ui/spinner"
import { cn } from "@/lib/utils"

const buttonVariants = cva(
 "inline-flex shrink-0 items-center justify-center gap-2 rounded-full text-sm font-semibold whitespace-nowrap transition-transform duration-200 ease-out active:scale-95 outline-none focus-visible:ring-[3px] focus-visible:ring-primary/50 disabled:pointer-events-none disabled:opacity-50",
 {
 variants: {
 variant: {
 default: "bg-primary text-primary-foreground hover:bg-primary/95",
 secondary: "border border-primary bg-transparent text-primary hover:bg-primary hover:text-primary-foreground",
 ghost: "bg-transparent text-primary hover:bg-primary/10",
 destructive: "bg-destructive text-destructive-foreground hover:bg-destructive/90",
 outline: "border border-border bg-transparent text-foreground hover:bg-muted/10",
 link: "text-primary underline-offset-4 hover:underline",
 },
 size: {
 default: "min-h-[48px] px-5 text-sm font-bold",
 sm: "min-h-[48px] px-4 text-xs font-bold",
 md: "h-10 px-5 text-sm",
 lg: "min-h-[48px] px-6 text-base font-bold",
 icon: "min-h-[48px] min-w-[48px]",
 },
 },
 defaultVariants: {
 variant: "default",
 size: "default",
 },
 }
)

export interface ButtonProps
 extends React.ComponentProps<"button">,
 VariantProps<typeof buttonVariants> {
 asChild?: boolean
 loading?: boolean
}

function Button({
 className,
 variant = "default",
 size = "default",
 asChild = false,
 loading = false,
 children,
 disabled,
 ...props
}: ButtonProps) {
 if (asChild) {
  return (
   <Slot.Root
    data-slot="button"
    data-variant={variant}
    data-size={size}
    className={cn(buttonVariants({ variant, size, className }))}
    {...props}
   >
    {children}
   </Slot.Root>
  )
 }

 return (
  <button
   data-slot="button"
   data-variant={variant}
   data-size={size}
   disabled={disabled || loading}
   className={cn(buttonVariants({ variant, size, className }))}
   {...props}
  >
   {loading ? <Spinner className="size-4 text-current animate-spin" /> : null}
   {children}
  </button>
 )
}

export { Button, buttonVariants }
