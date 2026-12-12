'use client';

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
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M10.4131 3.4541C14.2501 3.4541 17.3711 6.57421 17.3711 10.4111C17.3711 12.0663 16.7893 13.5876 15.8213 14.7842L15.7275 14.9014L15.833 15.0068L20.375 19.5498C20.6025 19.7766 20.603 20.146 20.375 20.374V20.375C20.2618 20.4889 20.1126 20.5459 19.9629 20.5459C19.8134 20.5458 19.6649 20.4887 19.5518 20.375L15.0078 15.8311L14.9014 15.7256L14.7852 15.8193C13.5895 16.7874 12.0673 17.3701 10.4131 17.3701C6.57617 17.3701 3.45509 14.2481 3.45508 10.4111C3.45508 6.57421 6.5761 3.4541 10.4131 3.4541ZM10.4131 4.62012C7.21908 4.62012 4.62109 7.21705 4.62109 10.4111C4.62111 13.6051 7.21901 16.2041 10.4131 16.2041C13.6072 16.2041 16.2051 13.6051 16.2051 10.4111C16.2051 7.21705 13.6071 4.62012 10.4131 4.62012Z" fill="currentColor" stroke="currentColor" strokeWidth="0.333333" />
    </svg>
  </button>;
}
