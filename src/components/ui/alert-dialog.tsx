"use client"

import { createContext, useContext, useImperativeHandle, useRef, type RefObject } from "react"
import { AlertDialog as AlertDialogPrimitive } from "@base-ui/react/alert-dialog"
import { cn } from "@/lib/utils"

const AlertDialog = AlertDialogPrimitive.Root
const CancelFocus = createContext<RefObject<HTMLButtonElement | null> | null>(null)

function AlertDialogTrigger(props: AlertDialogPrimitive.Trigger.Props) {
  return <AlertDialogPrimitive.Trigger data-slot="alert-dialog-trigger" {...props} />
}

function AlertDialogContent({ className, children, initialFocus, ...props }: AlertDialogPrimitive.Popup.Props) {
  const cancelRef = useRef<HTMLButtonElement>(null)
  return (
    <AlertDialogPrimitive.Portal>
      <AlertDialogPrimitive.Backdrop data-slot="alert-dialog-overlay" className="fixed inset-0 z-50 bg-background/75" />
      <AlertDialogPrimitive.Popup
        data-slot="alert-dialog-content"
        className={cn("fixed top-1/2 left-1/2 z-50 grid max-h-[calc(100dvh-var(--spacing)*8)] w-[calc(100%-var(--spacing)*8)] max-w-sm -translate-x-1/2 -translate-y-1/2 gap-4 overflow-auto rounded-xl bg-popover p-4 text-sm text-popover-foreground wrap-anywhere ring-1 ring-foreground/10 outline-none", className)}
        initialFocus={initialFocus ?? (() => cancelRef.current ?? true)}
        {...props}
      >
        <CancelFocus.Provider value={cancelRef}>{children}</CancelFocus.Provider>
      </AlertDialogPrimitive.Popup>
    </AlertDialogPrimitive.Portal>
  )
}

function AlertDialogTitle({ className, ...props }: AlertDialogPrimitive.Title.Props) {
  return <AlertDialogPrimitive.Title data-slot="alert-dialog-title" className={cn("text-base leading-snug font-medium", className)} {...props} />
}

function AlertDialogDescription({ className, ...props }: AlertDialogPrimitive.Description.Props) {
  return <AlertDialogPrimitive.Description data-slot="alert-dialog-description" className={cn("text-sm text-muted-foreground", className)} {...props} />
}

function AlertDialogCancel({ ref, ...props }: AlertDialogPrimitive.Close.Props) {
  const cancelRef = useContext(CancelFocus)
  const localRef = useRef<HTMLButtonElement>(null)
  useImperativeHandle(cancelRef, () => localRef.current!, [])
  useImperativeHandle(ref, () => localRef.current!, [])
  return <AlertDialogPrimitive.Close data-slot="alert-dialog-cancel" ref={localRef} {...props} />
}

function AlertDialogAction(props: AlertDialogPrimitive.Close.Props) {
  return <AlertDialogPrimitive.Close data-slot="alert-dialog-action" {...props} />
}

export { AlertDialog, AlertDialogTrigger, AlertDialogContent, AlertDialogTitle, AlertDialogDescription, AlertDialogCancel, AlertDialogAction }
