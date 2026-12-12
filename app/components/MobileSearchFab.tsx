'use client';

import { SearchIcon } from './ui/SearchIcons';
import { useState } from 'react';
import { usePathname } from 'next/navigation';
import { routeHasSearchFab, searchFab, useSearchFab } from '../../lib/searchFab';
import { useSesl } from './ThemeProvider';

/** SESL 9.5 search FAB beside the mobile tab bar; the page that owns search expands it into the plate. */
export default function MobileSearchFab() {
  const sesl = useSesl();
  const pathname = usePathname();
  const { available, open, suppressed } = useSearchFab();
  const state = !routeHasSearchFab(pathname) || suppressed ? 'away' : open ? 'hidden' : 'shown';
  // Only a FAB that has been away animates in; one already on screen at mount (a page load, or
  // the nav remounting) just stays put.
  const [hasBeenAway, setHasBeenAway] = useState(state === 'away');
  if (state === 'away' && !hasBeenAway) setHasBeenAway(true);
  if (!sesl) return null;
  return <button type="button" className="mobile-search-fab" data-state={state} data-arrive={hasBeenAway || undefined}
    aria-label="Search" aria-expanded={open} disabled={!available}
    aria-hidden={state !== 'shown' || undefined} tabIndex={state === 'shown' ? 0 : -1} onClick={() => searchFab.open()}>
    <SearchIcon />
  </button>;
}
