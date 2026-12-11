// shadcn/ui (MIT). See LICENSE.md and README.md in this directory.
"use client"

import * as React from "react"
import { cn } from "./utils"
import { Slider as SliderPrimitive } from "radix-ui"

function Slider({
  className,
  thumbLabel,
  valueText,
  defaultValue,
  value,
  min = 0,
  max = 100,
  ...props
}: React.ComponentProps<typeof SliderPrimitive.Root> & { thumbLabel?: string; valueText?: string }) {
  const _values = React.useMemo(
    () =>
      Array.isArray(value)
        ? value
        : Array.isArray(defaultValue)
          ? defaultValue
          : [min, max],
    [value, defaultValue, min, max]
  )

  return (
    <SliderPrimitive.Root
      data-slot="slider"
      defaultValue={defaultValue}
      value={value}
      min={min}
      max={max}
      className={cn(
        "rb:relative rb:flex rb:w-full rb:touch-none rb:items-center rb:select-none rb:data-[disabled]:opacity-50 rb:data-[orientation=vertical]:h-full rb:data-[orientation=vertical]:min-h-44 rb:data-[orientation=vertical]:w-auto rb:data-[orientation=vertical]:flex-col",
        className
      )}
      {...props}
    >
      <SliderPrimitive.Track
        data-slot="slider-track"
        className={cn(
          "rb:relative rb:grow rb:overflow-hidden rb:rounded-full rb:bg-muted rb:data-[orientation=horizontal]:h-1.5 rb:data-[orientation=horizontal]:w-full rb:data-[orientation=vertical]:h-full rb:data-[orientation=vertical]:w-1.5"
        )}
      >
        <SliderPrimitive.Range
          data-slot="slider-range"
          className={cn(
            "rb:absolute rb:bg-primary rb:data-[orientation=horizontal]:h-full rb:data-[orientation=vertical]:w-full"
          )}
        />
      </SliderPrimitive.Track>
      {Array.from({ length: _values.length }, (_, index) => (
        <SliderPrimitive.Thumb
          data-slot="slider-thumb"
          aria-label={thumbLabel}
          aria-valuetext={valueText}
          key={index}
          className="rb:block rb:size-4 rb:shrink-0 rb:rounded-full rb:border rb:border-primary rb:bg-white rb:shadow-sm rb:ring-ring/50 rb:transition-[color,box-shadow] rb:hover:ring-4 rb:focus-visible:ring-4 rb:focus-visible:outline-hidden rb:disabled:pointer-events-none rb:disabled:opacity-50"
        />
      ))}
    </SliderPrimitive.Root>
  )
}

export { Slider }
