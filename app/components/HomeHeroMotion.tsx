'use client';

import { useLayoutEffect } from 'react';

export default function HomeHeroMotion() {
  useLayoutEffect(() => {
    const root = document.documentElement;
    const restoring = root.hasAttribute('data-restoring-history');
    const navigation = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined;
    const reload = navigation?.type === 'reload' && !window.location.hash && !restoring;
    if (!reload) return;
    // A reload can restore scroll after hydration. Leave history and anchors alone.
    const reset = () => window.scrollTo({ top: 0, behavior: 'instant' });
    if (document.readyState === 'complete') {
      reset();
      return;
    }
    let frame = 0;
    const onShow = () => { frame = requestAnimationFrame(reset); };
    window.addEventListener('pageshow', onShow, { once: true });
    return () => {
      window.removeEventListener('pageshow', onShow);
      cancelAnimationFrame(frame);
    };
  }, []);
  return null;
}
