"use client"

import * as React from "react"
import { Dialog as DialogPrimitive } from "@base-ui/react/dialog"
import { cn } from "@/lib/utils"

const Sheet = DialogPrimitive.Root

function SheetTrigger(props: DialogPrimitive.Trigger.Props) {
  return <DialogPrimitive.Trigger data-slot="sheet-trigger" {...props} />
}

function SheetClose(props: DialogPrimitive.Close.Props) {
  return <DialogPrimitive.Close data-slot="sheet-close" {...props} />
}

function SheetContent({ className, side = "top", ...props }: DialogPrimitive.Popup.Props & { side?: "top" }) {
  return (
    <DialogPrimitive.Portal>
      <DialogPrimitive.Backdrop data-slot="sheet-overlay" className="fixed inset-0 z-50 bg-background/75" />
      <DialogPrimitive.Popup
        data-slot="sheet-content"
        data-side={side}
        className={cn("fixed inset-x-0 top-0 z-50 grid max-h-dvh gap-4 overflow-auto overscroll-contain border-b bg-popover p-4 text-sm text-popover-foreground wrap-anywhere shadow-lg outline-none", className)}
        {...props}
      />
    </DialogPrimitive.Portal>
  )
}

function SheetHeader({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="sheet-header" className={cn("flex flex-wrap items-center justify-between gap-2", className)} {...props} />
}

function SheetTitle({ className, ...props }: DialogPrimitive.Title.Props) {
  return <DialogPrimitive.Title data-slot="sheet-title" className={cn("min-w-0 text-base leading-snug font-medium", className)} {...props} />
}

export { Sheet, SheetTrigger, SheetContent, SheetHeader, SheetTitle, SheetClose }
