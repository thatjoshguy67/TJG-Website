// shadcn/ui (MIT). See LICENSE.md and README.md in this directory.
"use client"

import * as React from "react"
import { cn } from "./utils"
import { Close as XIcon } from "@thatjoshguy/oneui-icons"
import { Dialog as DialogPrimitive } from "radix-ui"

import { Button } from "./button"

function Dialog({
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Root>) {
  return <DialogPrimitive.Root data-slot="dialog" {...props} />
}

function DialogTrigger({
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Trigger>) {
  return <DialogPrimitive.Trigger data-slot="dialog-trigger" {...props} />
}

function DialogPortal({
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Portal>) {
  return <DialogPrimitive.Portal data-slot="dialog-portal" {...props} />
}

function DialogClose({
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Close>) {
  return <DialogPrimitive.Close data-slot="dialog-close" {...props} />
}

function DialogOverlay({
  className,
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Overlay>) {
  return (
    <DialogPrimitive.Overlay
      data-slot="dialog-overlay"
      className={cn(
        "rb:fixed rb:inset-0 rb:z-50 rb:bg-black/50 rb:data-[state=closed]:animate-out rb:data-[state=closed]:fade-out-0 rb:data-[state=open]:animate-in rb:data-[state=open]:fade-in-0",
        className
      )}
      {...props}
    />
  )
}

function DialogContent({
  className,
  children,
  showCloseButton = true,
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Content> & {
  showCloseButton?: boolean
}) {
  return (
    <DialogPortal data-slot="dialog-portal">
      <DialogOverlay />
      <DialogPrimitive.Content
        data-slot="dialog-content"
        className={cn("rb-shadcn", 
          "rb:fixed rb:top-[50%] rb:left-[50%] rb:z-50 rb:grid rb:w-full rb:max-w-[calc(100%-2rem)] rb:translate-x-[-50%] rb:translate-y-[-50%] rb:gap-4 rb:rounded-lg rb:border rb:bg-background rb:p-6 rb:shadow-lg rb:duration-200 rb:outline-none rb:data-[state=closed]:animate-out rb:data-[state=closed]:fade-out-0 rb:data-[state=closed]:zoom-out-95 rb:data-[state=open]:animate-in rb:data-[state=open]:fade-in-0 rb:data-[state=open]:zoom-in-95 rb:sm:max-w-lg",
          className
        )}
        {...props}
      >
        {children}
        {showCloseButton && (
          <DialogPrimitive.Close
            data-slot="dialog-close"
            className="rb:absolute rb:top-4 rb:right-4 rb:rounded-xs rb:opacity-70 rb:ring-offset-background rb:transition-opacity rb:hover:opacity-100 rb:focus:ring-2 rb:focus:ring-ring rb:focus:ring-offset-2 rb:focus:outline-hidden rb:disabled:pointer-events-none rb:data-[state=open]:bg-accent rb:data-[state=open]:text-muted-foreground rb:[&_svg]:pointer-events-none rb:[&_svg]:shrink-0 rb:[&_svg:not([class*='size-'])]:size-4"
          >
            <XIcon />
            <span className="rb:sr-only">Close</span>
          </DialogPrimitive.Close>
        )}
      </DialogPrimitive.Content>
    </DialogPortal>
  )
}

function DialogHeader({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="dialog-header"
      className={cn("rb:flex rb:flex-col rb:gap-2 rb:text-center rb:sm:text-left", className)}
      {...props}
    />
  )
}

function DialogFooter({
  className,
  showCloseButton = false,
  children,
  ...props
}: React.ComponentProps<"div"> & {
  showCloseButton?: boolean
}) {
  return (
    <div
      data-slot="dialog-footer"
      className={cn(
        "rb:flex rb:flex-col-reverse rb:gap-2 rb:sm:flex-row rb:sm:justify-end",
        className
      )}
      {...props}
    >
      {children}
      {showCloseButton && (
        <DialogPrimitive.Close asChild>
          <Button variant="outline">Close</Button>
        </DialogPrimitive.Close>
      )}
    </div>
  )
}

function DialogTitle({
  className,
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Title>) {
  return (
    <DialogPrimitive.Title
      data-slot="dialog-title"
      className={cn("rb:text-lg rb:leading-none rb:font-semibold", className)}
      {...props}
    />
  )
}

function DialogDescription({
  className,
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Description>) {
  return (
    <DialogPrimitive.Description
      data-slot="dialog-description"
      className={cn("rb:text-sm rb:text-muted-foreground", className)}
      {...props}
    />
  )
}

export {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogOverlay,
  DialogPortal,
  DialogTitle,
  DialogTrigger,
}
