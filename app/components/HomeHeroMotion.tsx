'use client';

import { useLayoutEffect, useRef } from 'react';

export default function HomeHeroMotion() {
  const anchor = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    // The document's original load type survives every in-app Back navigation.
    if (document.documentElement.hasAttribute('data-restoring-history')) return;
    const navigationEntry = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined;
    if (navigationEntry?.type === "reload" && !window.location.hash && window.scrollY > 0) {
      window.scrollTo(0, 0);
    }
  }, []);

  useLayoutEffect(() => {
    const hero = anchor.current?.closest('.hero-section');
    if (!hero || !window.IntersectionObserver) return;
    const observer = new IntersectionObserver(([entry]) => {
      hero.toggleAttribute('data-offscreen', !entry.isIntersecting);
    });
    observer.observe(hero);
    return () => observer.disconnect();
  }, []);

  return <span hidden ref={anchor} />;
}
