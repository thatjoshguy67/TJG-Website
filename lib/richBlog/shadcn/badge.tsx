// shadcn/ui (MIT). See LICENSE.md and README.md in this directory.
import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "./utils"
import { Slot } from "radix-ui"

const badgeVariants = cva(
  "rb:inline-flex rb:w-fit rb:shrink-0 rb:items-center rb:justify-center rb:gap-1 rb:overflow-hidden rb:rounded-full rb:border rb:border-transparent rb:px-2 rb:py-0.5 rb:text-xs rb:font-medium rb:whitespace-nowrap rb:transition-[color,box-shadow] rb:focus-visible:border-ring rb:focus-visible:ring-[3px] rb:focus-visible:ring-ring/50 rb:aria-invalid:border-destructive rb:aria-invalid:ring-destructive/20 rb:dark:aria-invalid:ring-destructive/40 rb:[&>svg]:pointer-events-none rb:[&>svg]:size-3",
  {
    variants: {
      variant: {
        default: "rb:bg-primary rb:text-primary-foreground rb:[a&]:hover:bg-primary/90",
        secondary:
          "rb:bg-secondary rb:text-secondary-foreground rb:[a&]:hover:bg-secondary/90",
        destructive:
          "rb:bg-destructive rb:text-white rb:focus-visible:ring-destructive/20 rb:dark:bg-destructive/60 rb:dark:focus-visible:ring-destructive/40 rb:[a&]:hover:bg-destructive/90",
        outline:
          "rb:border-border rb:text-foreground rb:[a&]:hover:bg-accent rb:[a&]:hover:text-accent-foreground",
        ghost: "rb:[a&]:hover:bg-accent rb:[a&]:hover:text-accent-foreground",
        link: "rb:text-primary rb:underline-offset-4 rb:[a&]:hover:underline",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
)

function Badge({
  className,
  variant = "default",
  asChild = false,
  ...props
}: React.ComponentProps<"span"> &
  VariantProps<typeof badgeVariants> & { asChild?: boolean }) {
  const Comp = asChild ? Slot.Root : "span"

  return (
    <Comp
      data-slot="badge"
      data-variant={variant}
      className={cn(badgeVariants({ variant }), className)}
      {...props}
    />
  )
}

export { Badge, badgeVariants }
