'use client';

import { useSyncExternalStore } from 'react';

/** Mobile SESL search FAB: the nav renders the button, the page owns the search plate. */
type SearchFabState = { available: boolean; open: boolean; closing: boolean; suppressed: boolean };

const SERVER_STATE: SearchFabState = { available: false, open: false, closing: false, suppressed: false };
let state: SearchFabState = SERVER_STATE;
let focusSearch: (() => void) | null = null;
const listeners = new Set<() => void>();

function set(next: Partial<SearchFabState>) {
  state = { ...state, ...next };
  listeners.forEach(listener => listener());
}

/** Routes whose page owns a search plate. The FAB stays put across navigation between them,
 * including while the next page is still loading and has not registered yet. */
export function routeHasSearchFab(pathname: string | null) {
  return Boolean(pathname && /^\/(?:blog(?:\/[^/]+){0,2}|settings\/feature-flags)\/?$/.test(pathname));
}

export const searchFab = {
  getState: () => state,
  /** Called by the page that owns the search plate. Returns an unregister function. */
  register(focus: () => void) {
    focusSearch = focus;
    set({ available: true, open: false, closing: false });
    return () => { if (focusSearch === focus) { focusSearch = null; set({ available: false, open: false, closing: false }); } };
  },
  /** Called by a search route whose search is turned off, so the FAB steps away. */
  suppress() {
    set({ suppressed: true });
    return () => set({ suppressed: false });
  },
  /** Opens the plate and focuses it within the same user gesture, so mobile keyboards open. */
  open() {
    if (!focusSearch) return;
    set({ open: true, closing: false });
    focusSearch();
  },
  /** The plate has started collapsing back into the FAB; the tab bar must clear the FAB lane now. */
  startClosing() { set({ closing: true }); },
  close() { set({ open: false, closing: false }); },
};

const subscribe = (listener: () => void) => { listeners.add(listener); return () => { listeners.delete(listener); }; };
export function useSearchFab() {
  return useSyncExternalStore(subscribe, () => state, () => SERVER_STATE);
}
