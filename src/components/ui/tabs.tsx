"use client"

import type { ComponentProps } from "react"
import { Tabs as TabsPrimitive } from "@base-ui/react/tabs"
import { cn } from "@/lib/utils"

function Tabs({ className, ...props }: ComponentProps<typeof TabsPrimitive.Root>) {
  return <TabsPrimitive.Root data-slot="tabs" className={(state) => cn("flex min-w-0 gap-2 data-[orientation=horizontal]:flex-col", typeof className === "function" ? className(state) : className)} {...props} />
}

type TabsListProps = ComponentProps<typeof TabsPrimitive.List> & { variant?: "default" | "line" }

function TabsList({ className, variant = "default", activateOnFocus = false, ...props }: TabsListProps) {
  return (
    <TabsPrimitive.List
      data-slot="tabs-list" data-variant={variant} activateOnFocus={activateOnFocus}
      className={(state) => cn(
        "group/tabs-list flex w-fit min-w-0 max-w-full items-stretch gap-1 data-[orientation=horizontal]:flex-wrap data-[orientation=vertical]:flex-col",
        variant === "default" && "rounded-lg bg-muted p-1",
        typeof className === "function" ? className(state) : className,
      )}
      {...props}
    />
  )
}

function TabsTrigger({ className, ...props }: ComponentProps<typeof TabsPrimitive.Tab>) {
  return (
    <TabsPrimitive.Tab
      data-slot="tabs-trigger"
      className={(state) => cn(
        "min-h-8 min-w-0 rounded-md border border-transparent px-2 py-1 text-sm font-medium text-muted-foreground wrap-anywhere outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset data-active:text-foreground data-disabled:pointer-events-none data-disabled:opacity-50",
        "group-data-[variant=default]/tabs-list:data-active:bg-background group-data-[variant=default]/tabs-list:data-active:shadow-sm",
        "group-data-[variant=line]/tabs-list:rounded-none group-data-[variant=line]/tabs-list:data-[orientation=horizontal]:data-active:border-b-primary group-data-[variant=line]/tabs-list:data-[orientation=vertical]:data-active:border-e-primary",
        typeof className === "function" ? className(state) : className,
      )}
      {...props}
    />
  )
}

function TabsContent({ className, ...props }: ComponentProps<typeof TabsPrimitive.Panel>) {
  return (
    <TabsPrimitive.Panel
      data-slot="tabs-content"
      className={(state) => cn("min-w-0 wrap-anywhere outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset", typeof className === "function" ? className(state) : className)}
      {...props}
    />
  )
}

export { Tabs, TabsList, TabsTrigger, TabsContent }
