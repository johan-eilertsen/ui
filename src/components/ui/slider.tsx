"use client"

import type { Ref } from "react"
import { Slider as SliderPrimitive } from "@base-ui/react/slider"
import { cn } from "@/lib/utils"

type SliderProps<Value extends number | readonly number[]> = SliderPrimitive.Root.Props<Value> & {
  ref?: Ref<HTMLDivElement>
  getAriaLabel?: SliderPrimitive.Thumb.Props["getAriaLabel"]
  getAriaValueText?: SliderPrimitive.Thumb.Props["getAriaValueText"]
}

function Slider<Value extends number | readonly number[]>({
  className, defaultValue, value, getAriaLabel, getAriaValueText,
  "aria-label": label, "aria-labelledby": labelledBy, "aria-valuetext": valueText, ...props
}: SliderProps<Value>) {
  const values = value ?? defaultValue
  const count = Array.isArray(values) ? values.length : 1
  return (
    <SliderPrimitive.Root
      data-slot="slider" value={value} defaultValue={defaultValue}
      className={(state) => cn("min-w-0 data-disabled:opacity-50", typeof className === "function" ? className(state) : className)}
      {...props}
    >
      <SliderPrimitive.Control
        data-slot="slider-control"
        className="relative flex items-center select-none data-[orientation=horizontal]:min-h-8 data-[orientation=horizontal]:w-full data-[orientation=horizontal]:touch-pan-y data-[orientation=vertical]:h-40 data-[orientation=vertical]:min-w-8 data-[orientation=vertical]:touch-pan-x data-[orientation=vertical]:flex-col"
      >
        <SliderPrimitive.Track
          data-slot="slider-track"
          className="relative grow overflow-hidden rounded-full bg-muted-foreground/30 data-[orientation=horizontal]:h-1.5 data-[orientation=vertical]:w-1.5"
        >
          <SliderPrimitive.Indicator data-slot="slider-indicator" className="bg-primary" />
        </SliderPrimitive.Track>
        {Array.from({ length: count }, (_, index) => (
          <SliderPrimitive.Thumb
            key={index} index={index} data-slot="slider-thumb"
            aria-label={label} aria-labelledby={labelledBy} aria-valuetext={valueText}
            getAriaLabel={getAriaLabel} getAriaValueText={getAriaValueText}
            className="relative block size-4 shrink-0 rounded-full border border-primary bg-background shadow-sm has-focus-visible:ring-2 has-focus-visible:ring-ring has-focus-visible:ring-offset-2 has-focus-visible:ring-offset-background"
          />
        ))}
      </SliderPrimitive.Control>
    </SliderPrimitive.Root>
  )
}

export { Slider }
