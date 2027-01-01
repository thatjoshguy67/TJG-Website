'use client';

export { searchFab, useSearchFab } from '@thatjoshguy/oneui/search';

/** Routes whose page owns a search plate. The FAB stays put across navigation between them,
 * including while the next page is still loading and has not registered yet. */
export function routeHasSearchFab(pathname: string | null) {
  return Boolean(pathname && /^\/(?:blog(?:\/[^/]+){0,2}|settings\/feature-flags|playground(?:\/all)?)\/?$/.test(pathname));
}
