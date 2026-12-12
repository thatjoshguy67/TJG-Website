'use client';
import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { HoverCard, HoverCardContent, HoverCardTrigger } from './shadcn/hover-card';
import { hintError, type HintDefinition } from './hintData';

export function Hint({ definition, children, editable = false }: { definition: HintDefinition; children?: ReactNode; editable?: boolean }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  const trigger = useRef<HTMLSpanElement>(null), content = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const outside = (event: PointerEvent) => { if (!trigger.current?.contains(event.target as Node) && !content.current?.contains(event.target as Node)) setOpen(false); };
    document.addEventListener('pointerdown', outside);
    return () => document.removeEventListener('pointerdown', outside);
  }, [open]);
  if (hintError(definition)) return <>{children}</>;
  return <HoverCard open={open} onOpenChange={setOpen} openDelay={200} closeDelay={150}>
    <HoverCardTrigger asChild><span ref={trigger} className="rich-blog-hint-trigger" role={editable ? undefined : "button"} tabIndex={editable ? undefined : 0} aria-expanded={open} aria-controls={open ? id : undefined} aria-describedby={open ? id : undefined} onClick={() => { if (!editable) setOpen(true); }} onKeyDown={event => {
      if (editable && event.key !== 'Escape') return;
      if (event.key === 'Escape') { event.preventDefault(); setOpen(false); }
      if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); setOpen(true); }
    }}>{children}</span></HoverCardTrigger>
    <HoverCardContent ref={content} id={id} className="rich-blog-hint-content" sideOffset={8} collisionPadding={16} onEscapeKeyDown={() => setOpen(false)}>
      {definition.title && <strong>{definition.title}</strong>}<p>{definition.text}</p>{definition.footer && <small>{definition.footer}</small>}
    </HoverCardContent>
  </HoverCard>;
}
