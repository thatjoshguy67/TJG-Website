// shadcn/ui (MIT). See LICENSE.md and README.md in this directory.
"use client"

import { observeTableEdges } from "./tableEdges"
import * as React from "react"
import { cn } from "./utils"
import { TABLE_STYLES } from "./tableStyles"

function Table({ className, ...props }: React.ComponentProps<"table">) {
  const frame = React.useRef<HTMLDivElement>(null)
  React.useEffect(() => {
    if (frame.current) return observeTableEdges(frame.current)
  }, [])
  return (
    <div
      ref={frame}
      data-slot="table-container"
      className={TABLE_STYLES.container}
      tabIndex={0}
      role="region"
      aria-label={props["aria-label"] || "Table — scroll horizontally"}
    >
      <table
        data-slot="table"
        className={cn(TABLE_STYLES.table, className)}
        {...props}
      />
    </div>
  )
}

function TableHeader({ className, ...props }: React.ComponentProps<"thead">) {
  return (
    <thead
      data-slot="table-header"
      className={cn(TABLE_STYLES.header, className)}
      {...props}
    />
  )
}

function TableBody({ className, ...props }: React.ComponentProps<"tbody">) {
  return (
    <tbody
      data-slot="table-body"
      className={cn(TABLE_STYLES.body, className)}
      {...props}
    />
  )
}

function TableFooter({ className, ...props }: React.ComponentProps<"tfoot">) {
  return (
    <tfoot
      data-slot="table-footer"
      className={cn(TABLE_STYLES.footer, className)}
      {...props}
    />
  )
}

function TableRow({ className, ...props }: React.ComponentProps<"tr">) {
  return (
    <tr
      data-slot="table-row"
      className={cn(TABLE_STYLES.row, className)}
      {...props}
    />
  )
}

function TableHead({ className, ...props }: React.ComponentProps<"th">) {
  return (
    <th
      data-slot="table-head"
      className={cn(TABLE_STYLES.head, className)}
      {...props}
    />
  )
}

function TableCell({ className, ...props }: React.ComponentProps<"td">) {
  return (
    <td
      data-slot="table-cell"
      className={cn(TABLE_STYLES.cell, className)}
      {...props}
    />
  )
}

function TableCaption({
  className,
  ...props
}: React.ComponentProps<"caption">) {
  return (
    <caption
      data-slot="table-caption"
      className={cn(TABLE_STYLES.caption, className)}
      {...props}
    />
  )
}

export {
  Table,
  TableHeader,
  TableBody,
  TableFooter,
  TableHead,
  TableRow,
  TableCell,
  TableCaption,
}
