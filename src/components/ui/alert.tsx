import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "@/lib/utils"

const alertVariants = cva(
  "grid min-w-0 gap-2 rounded-lg border text-left text-sm wrap-anywhere",
  {
    variants: {
      variant: {
        default: "bg-card text-card-foreground",
        success: "bg-[var(--alert-success-background,var(--color-accent))] text-[color:var(--alert-success-foreground,var(--color-accent-foreground))]",
        warning: "bg-[var(--alert-warning-background,var(--color-secondary))] text-[color:var(--alert-warning-foreground,var(--color-secondary-foreground))]",
        destructive: "border-destructive bg-card text-destructive",
      },
      size: {
        default: "p-4",
        compact: "px-2.5 py-2",
        flush: "rounded-none border-0",
      },
    },
    defaultVariants: { variant: "default", size: "default" },
  }
)

function Alert({ className, variant, size, ...props }: React.ComponentProps<"div"> & VariantProps<typeof alertVariants>) {
  return <div data-slot="alert" className={cn(alertVariants({ variant, size }), className)} {...props} />
}

function AlertDescription({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="alert-description" className={cn("[&_a]:underline [&_a]:underline-offset-3", className)} {...props} />
}

export { Alert, AlertDescription }
