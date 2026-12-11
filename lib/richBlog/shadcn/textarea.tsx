// shadcn/ui (MIT). See LICENSE.md and README.md in this directory.
import * as React from "react"
import { cn } from "./utils"

function Textarea({ className, ...props }: React.ComponentProps<"textarea">) {
  return (
    <textarea
      data-slot="textarea"
      className={cn(
        "rb:flex rb:field-sizing-content rb:min-h-16 rb:w-full rb:rounded-md rb:border rb:border-input rb:bg-transparent rb:px-3 rb:py-2 rb:text-base rb:shadow-xs rb:transition-[color,box-shadow] rb:outline-none rb:placeholder:text-muted-foreground rb:focus-visible:border-ring rb:focus-visible:ring-[3px] rb:focus-visible:ring-ring/50 rb:disabled:cursor-not-allowed rb:disabled:opacity-50 rb:aria-invalid:border-destructive rb:aria-invalid:ring-destructive/20 rb:md:text-sm rb:dark:bg-input/30 rb:dark:aria-invalid:ring-destructive/40",
        className
      )}
      {...props}
    />
  )
}

export { Textarea }
