// shadcn/ui (MIT). See LICENSE.md and README.md in this directory.
import * as React from "react"
import { cn } from "./utils"

function Input({ className, type, ...props }: React.ComponentProps<"input">) {
  return (
    <input
      type={type}
      data-slot="input"
      className={cn(
        "rb:h-9 rb:w-full rb:min-w-0 rb:rounded-md rb:border rb:border-input rb:bg-transparent rb:px-3 rb:py-1 rb:text-base rb:shadow-xs rb:transition-[color,box-shadow] rb:outline-none rb:selection:bg-primary rb:selection:text-primary-foreground rb:file:inline-flex rb:file:h-7 rb:file:border-0 rb:file:bg-transparent rb:file:text-sm rb:file:font-medium rb:file:text-foreground rb:placeholder:text-muted-foreground rb:disabled:pointer-events-none rb:disabled:cursor-not-allowed rb:disabled:opacity-50 rb:md:text-sm rb:dark:bg-input/30",
        "rb:focus-visible:border-ring rb:focus-visible:ring-[3px] rb:focus-visible:ring-ring/50",
        "rb:aria-invalid:border-destructive rb:aria-invalid:ring-destructive/20 rb:dark:aria-invalid:ring-destructive/40",
        className
      )}
      {...props}
    />
  )
}

export { Input }
