'use client';

import { addTransitionType, startTransition, ViewTransition, type ReactNode } from 'react';

export function canAnimateList() {
  const root = document.documentElement;
  return root.hasAttribute('data-sesl-redesign') && root.dataset.blurQuality !== 'light' &&
    !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

// Keep list motion out of route transitions. Only explicitly marked updates
// take snapshots, never history restoration or the initial layout preference.
export function changeList(update: () => void) {
  if (!canAnimateList() || !document.startViewTransition) {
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
