// shadcn/ui (MIT). See LICENSE.md and README.md in this directory.
"use client"

import * as React from "react"
import { cn } from "./utils"
import { Tooltip as TooltipPrimitive } from "radix-ui"

function TooltipProvider({
  delayDuration = 0,
  ...props
}: React.ComponentProps<typeof TooltipPrimitive.Provider>) {
  return (
    <TooltipPrimitive.Provider
      data-slot="tooltip-provider"
      delayDuration={delayDuration}
      {...props}
    />
  )
}

function Tooltip({
  ...props
}: React.ComponentProps<typeof TooltipPrimitive.Root>) {
  return <TooltipPrimitive.Root data-slot="tooltip" {...props} />
}

function TooltipTrigger({
  ...props
}: React.ComponentProps<typeof TooltipPrimitive.Trigger>) {
  return <TooltipPrimitive.Trigger data-slot="tooltip-trigger" {...props} />
}

function TooltipContent({
  className,
  sideOffset = 0,
  children,
  ...props
}: React.ComponentProps<typeof TooltipPrimitive.Content>) {
  return (
    <TooltipPrimitive.Portal>
      <TooltipPrimitive.Content
        data-slot="tooltip-content"
        sideOffset={sideOffset}
        className={cn("rb-shadcn", 
          "rb:z-50 rb:w-fit rb:origin-(--radix-tooltip-content-transform-origin) rb:animate-in rb:rounded-md rb:bg-foreground rb:px-3 rb:py-1.5 rb:text-xs rb:text-balance rb:text-background rb:fade-in-0 rb:zoom-in-95 rb:data-[side=bottom]:slide-in-from-top-2 rb:data-[side=left]:slide-in-from-right-2 rb:data-[side=right]:slide-in-from-left-2 rb:data-[side=top]:slide-in-from-bottom-2 rb:data-[state=closed]:animate-out rb:data-[state=closed]:fade-out-0 rb:data-[state=closed]:zoom-out-95",
          className
        )}
        {...props}
      >
        {children}
        <TooltipPrimitive.Arrow className="rb:z-50 rb:size-2.5 rb:translate-y-[calc(-50%_-_2px)] rb:rotate-45 rb:rounded-[2px] rb:bg-foreground rb:fill-foreground" />
      </TooltipPrimitive.Content>
    </TooltipPrimitive.Portal>
  )
}

export { Tooltip, TooltipTrigger, TooltipContent, TooltipProvider }
