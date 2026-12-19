'use client';

import { addTransitionType, startTransition, useEffect, useState, ViewTransition, type ReactNode } from 'react';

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

/** Keep input echo synchronous and take one list snapshot after a burst of typing. */
export function useListQuery(query: string) {
  const [filter, setFilter] = useState(query);
  useEffect(() => {
    if (query === filter) return;
    const delay = query && typeof document.startViewTransition === 'function' && canAnimateList() ? 100 : 0;
    const timer = setTimeout(() => changeList(() => setFilter(query)), delay);
    return () => clearTimeout(timer);
  }, [query, filter]);
  return filter.trim().toLowerCase();
}

const motion = { 'sesl-list': 'sesl-list-item', default: 'none' };
export function ListMotion({ id, children }: { id: string; children: ReactNode }) {
  return <ViewTransition name={`item-${id.replace(/[^a-zA-Z0-9_-]/g, c => '_' + c.charCodeAt(0))}`}
    default="none" enter={motion} exit={motion} update={motion} share={motion}>
    {children}
  </ViewTransition>;
}
