// shadcn/ui (MIT). Source: new-york-v4/hover-card.json; see LICENSE.md.
'use client';
import * as React from 'react';
import { HoverCard as HoverCardPrimitive } from 'radix-ui';
import { cn } from './utils';
function HoverCard(props: React.ComponentProps<typeof HoverCardPrimitive.Root>) {
  return <HoverCardPrimitive.Root data-slot="hover-card" {...props} />;
}
function HoverCardTrigger(props: React.ComponentProps<typeof HoverCardPrimitive.Trigger>) {
  return <HoverCardPrimitive.Trigger data-slot="hover-card-trigger" {...props} />;
}
function HoverCardContent({ className, align = 'center', sideOffset = 4, ...props }: React.ComponentProps<typeof HoverCardPrimitive.Content>) {
  return <HoverCardPrimitive.Portal data-slot="hover-card-portal"><HoverCardPrimitive.Content data-slot="hover-card-content" align={align} sideOffset={sideOffset} className={cn('rb-shadcn', 'rb:z-50 rb:w-64 rb:origin-(--radix-hover-card-content-transform-origin) rb:rounded-md rb:border rb:bg-popover rb:p-4 rb:text-popover-foreground rb:shadow-md rb:outline-hidden rb:data-[side=bottom]:slide-in-from-top-2 rb:data-[side=left]:slide-in-from-right-2 rb:data-[side=right]:slide-in-from-left-2 rb:data-[side=top]:slide-in-from-bottom-2 rb:data-[state=closed]:animate-out rb:data-[state=closed]:fade-out-0 rb:data-[state=closed]:zoom-out-95 rb:data-[state=open]:animate-in rb:data-[state=open]:fade-in-0 rb:data-[state=open]:zoom-in-95', className)} {...props} /></HoverCardPrimitive.Portal>;
}
export { HoverCard, HoverCardTrigger, HoverCardContent };
