"use client"

import type { ComponentProps } from "react"
import { Popover as PopoverPrimitive } from "@base-ui/react/popover"
import { cn } from "@/lib/utils"

const Popover = PopoverPrimitive.Root

function PopoverTrigger(props: ComponentProps<typeof PopoverPrimitive.Trigger>) {
  return <PopoverPrimitive.Trigger data-slot="popover-trigger" {...props} />
}

type PopoverContentProps = ComponentProps<typeof PopoverPrimitive.Popup> & {
  container?: PopoverPrimitive.Portal.Props["container"]
  positionerProps?: ComponentProps<typeof PopoverPrimitive.Positioner>
}

function PopoverContent({ className, container, positionerProps, ...props }: PopoverContentProps) {
  const { className: positionerClassName, ...placement } = positionerProps ?? {}
  return (
    <PopoverPrimitive.Portal container={container}>
      <PopoverPrimitive.Positioner
        side="bottom" align="start" sideOffset={6} collisionPadding={8}
        className={(state) => cn("isolate z-50", typeof positionerClassName === "function" ? positionerClassName(state) : positionerClassName)}
        {...placement}
      >
        <PopoverPrimitive.Popup
          data-slot="popover-content"
          className={(state) => cn(
            "w-64 max-w-(--available-width) max-h-(--available-height) origin-(--transform-origin) overflow-auto rounded-lg bg-popover p-4 text-sm text-popover-foreground wrap-anywhere shadow-md ring-1 ring-foreground/10 outline-none",
            "transition-[opacity,transform] duration-[var(--popover-duration,150ms)] ease-[var(--popover-easing,ease-out)] data-starting-style:transform-[scale(.97)] data-starting-style:opacity-0 data-ending-style:transform-[scale(.97)] data-ending-style:opacity-0 motion-reduce:transition-none motion-reduce:duration-0",
            typeof className === "function" ? className(state) : className,
          )}
          {...props}
        />
      </PopoverPrimitive.Positioner>
    </PopoverPrimitive.Portal>
  )
}

export { Popover, PopoverTrigger, PopoverContent }
