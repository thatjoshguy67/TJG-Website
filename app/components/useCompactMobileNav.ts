import { homeScrollY } from './homeScroll';
import { useLayoutEffect, useRef, type RefObject } from 'react';

// A little travel filters out finger jitter. Reveal sooner than we hide.
const HIDE_DISTANCE = 24;
const SHOW_DISTANCE = 8;

export function useCompactMobileNav(ref: RefObject<HTMLDivElement | null>, enabled: boolean, pathname: string | null) {
  // The rail is unmounted on articles. Restore its last width before
  // the back transition takes a snapshot, even before scroll restoration.
  const lastCompactPath = useRef<string | null>(null);
  useLayoutEffect(() => {
    const rail = ref.current;
    if (!enabled || !rail) return;

    const mobile = window.matchMedia('(max-width: 699px)');
    // Clamp elastic overscroll so a bounce at the bottom doesn't reveal labels.
    const position = () => Math.max(0, Math.min(homeScrollY(), document.documentElement.scrollHeight - window.innerHeight));
    let anchor = 0;
    let compact = false;
    const scroll = () => {
      const y = position();
      // Track the last turning point, including slow scrolls over many frames.
      anchor = compact ? Math.max(anchor, y) : Math.min(anchor, y);
      const next = compact ? y > 0 && anchor - y < SHOW_DISTANCE : y - anchor >= HIDE_DISTANCE;
      if (next === compact) return;
      compact = next;
      lastCompactPath.current = compact ? pathname : null;
      anchor = y;
      rail.dataset.scrollLabels = compact ? 'hidden' : 'shown';
    };
    const reset = () => {
      window.removeEventListener('scroll', scroll);
      delete rail.dataset.scrollLabels;
      if (!mobile.matches) {
        lastCompactPath.current = null;
        return;
      }
      compact = Boolean(pathname && lastCompactPath.current === pathname &&
        (homeScrollY() > 0 || document.documentElement.hasAttribute('data-restoring-history')));
      anchor = position();
      rail.dataset.scrollLabels = compact ? 'hidden' : 'shown';
      window.addEventListener('scroll', scroll, { passive: true });
    };
    reset();
    window.addEventListener('homeoffsetchange', reset);
    mobile.addEventListener('change', reset);
    return () => {
      window.removeEventListener('homeoffsetchange', reset);
      window.removeEventListener('scroll', scroll);
      mobile.removeEventListener('change', reset);
      delete rail.dataset.scrollLabels;
    };
  }, [ref, enabled, pathname]);
}
