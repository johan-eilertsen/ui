import * as React from "react"
import { cn } from "@/lib/utils"

function Card({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="card" className={cn("grid min-w-0 gap-4 rounded-[calc(var(--radius-md)+var(--spacing)*4+1px)] border bg-card py-4 text-sm text-card-foreground wrap-anywhere", className)} {...props} />
}

function CardHeader({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="card-header" className={cn("grid min-w-0 gap-1 px-4", className)} {...props} />
}

function CardTitle({ as: Heading = "h3", className, ...props }: React.ComponentProps<"h3"> & { as?: "h1" | "h2" | "h3" }) {
  return <Heading data-slot="card-title" className={cn("text-base leading-snug font-medium", className)} {...props} />
}

function CardDescription({ className, ...props }: React.ComponentProps<"p">) {
  return <p data-slot="card-description" className={cn("text-sm text-muted-foreground", className)} {...props} />
}

function CardContent({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="card-content" className={cn("min-w-0 px-4", className)} {...props} />
}

function CardInset({ className, shape = "concentric", ...props }: React.ComponentProps<"div"> & { shape?: "sharp" | "concentric" }) {
  return (
    <div
      data-slot="card-inset"
      data-shape={shape}
      className={cn("min-w-0 border bg-muted p-3 text-foreground data-[shape=concentric]:rounded-md", className)}
      {...props}
    />
  )
}

export { Card, CardHeader, CardTitle, CardDescription, CardContent, CardInset }
