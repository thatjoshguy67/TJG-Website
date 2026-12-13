'use client';

import { addTransitionType, startTransition, ViewTransition, type ReactNode } from 'react';

// Keep list motion out of route transitions. Only explicitly marked updates
// take snapshots, never history restoration or the initial layout preference.
export function changeList(update: () => void) {
  if (!document.documentElement.hasAttribute('data-sesl-redesign') ||
      !document.startViewTransition || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    update();
    return;
  }
  startTransition(() => {
    addTransitionType('sesl-list');
    update();
  });
}

const motion = { 'sesl-list': 'sesl-list-item', default: 'none' };
export function ListMotion({ id, children }: { id: string; children: ReactNode }) {
  return <ViewTransition name={`item-${id.replace(/[^a-zA-Z0-9_-]/g, c => '_' + c.charCodeAt(0))}`}
    default="none" enter={motion} exit={motion} update={motion} share={motion}>
    {children}
  </ViewTransition>;
}
