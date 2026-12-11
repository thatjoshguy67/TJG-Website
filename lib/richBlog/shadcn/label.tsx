// shadcn/ui (MIT). See LICENSE.md and README.md in this directory.
"use client"

import * as React from "react"
import { cn } from "./utils"
import { Label as LabelPrimitive } from "radix-ui"

function Label({
  className,
  ...props
}: React.ComponentProps<typeof LabelPrimitive.Root>) {
  return (
    <LabelPrimitive.Root
      data-slot="label"
      className={cn(
        "rb:flex rb:items-center rb:gap-2 rb:text-sm rb:leading-none rb:font-medium rb:select-none rb:group-data-[disabled=true]:pointer-events-none rb:group-data-[disabled=true]:opacity-50 rb:peer-disabled:cursor-not-allowed rb:peer-disabled:opacity-50",
        className
      )}
      {...props}
    />
  )
}

export { Label }
