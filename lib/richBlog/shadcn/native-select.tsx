// shadcn/ui (MIT). See LICENSE.md and README.md in this directory.
import * as React from "react"
import { cn } from "./utils"
import { ArrowDown as ChevronDownIcon } from "@thatjoshguy/oneui-icons"

function NativeSelect({
  className,
  size = "default",
  ...props
}: Omit<React.ComponentProps<"select">, "size"> & { size?: "sm" | "default" }) {
  return (
    <div
      className="rb:group/native-select rb:relative rb:w-fit rb:has-[select:disabled]:opacity-50"
      data-slot="native-select-wrapper"
    >
      <select
        data-slot="native-select"
        data-size={size}
        className={cn(
          "rb:h-9 rb:w-full rb:min-w-0 rb:appearance-none rb:rounded-md rb:border rb:border-input rb:bg-transparent rb:px-3 rb:py-2 rb:pr-9 rb:text-sm rb:shadow-xs rb:transition-[color,box-shadow] rb:outline-none rb:selection:bg-primary rb:selection:text-primary-foreground rb:placeholder:text-muted-foreground rb:disabled:pointer-events-none rb:disabled:cursor-not-allowed rb:data-[size=sm]:h-8 rb:data-[size=sm]:py-1 rb:dark:bg-input/30 rb:dark:hover:bg-input/50",
          "rb:focus-visible:border-ring rb:focus-visible:ring-[3px] rb:focus-visible:ring-ring/50",
          "rb:aria-invalid:border-destructive rb:aria-invalid:ring-destructive/20 rb:dark:aria-invalid:ring-destructive/40",
          className
        )}
        {...props}
      />
      <ChevronDownIcon
        className="rb:pointer-events-none rb:absolute rb:top-1/2 rb:right-3.5 rb:size-4 rb:-translate-y-1/2 rb:text-muted-foreground rb:opacity-50 rb:select-none"
        aria-hidden="true"
        data-slot="native-select-icon"
      />
    </div>
  )
}

function NativeSelectOption({
  className,
  ...props
}: React.ComponentProps<"option">) {
  return (
    <option
      data-slot="native-select-option"
      className={cn("rb:bg-[Canvas] rb:text-[CanvasText]", className)}
      {...props}
    />
  )
}

function NativeSelectOptGroup({
  className,
  ...props
}: React.ComponentProps<"optgroup">) {
  return (
    <optgroup
      data-slot="native-select-optgroup"
      className={cn("rb:bg-[Canvas] rb:text-[CanvasText]", className)}
      {...props}
    />
  )
}

export { NativeSelect, NativeSelectOptGroup, NativeSelectOption }
