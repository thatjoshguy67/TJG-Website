'use client';

import { useLayoutEffect } from 'react';

export default function HomeHeroMotion() {
  useLayoutEffect(() => {
    const root = document.documentElement;
    const restoring = root.hasAttribute('data-restoring-history');
    const navigation = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined;
    const reload = navigation?.type === 'reload' && !window.location.hash && !restoring;
    const hero = document.querySelector<HTMLElement>('.home-page .hero-role-wrapper');
    if (!hero?.querySelector('.hero-backdrop') || root.dataset.browser !== 'samsung' || !window.matchMedia('(pointer: coarse)').matches) {
      if (reload && window.scrollY > 0) window.scrollTo(0, 0);
      return;
    }

    // Reserve one status strip in document space. Leave anchors and history
    // restoration in control of their own initial scroll destinations.
    const offset = 48;
    root.dataset.homeOffset = String(offset);
    hero.style.marginTop = offset + 'px';
    const align = () => {
      // Keep the hero stationary during the last part of a pull to the top.
      const top = window.scrollY < offset - .5 ? Math.max(0, window.scrollY) - offset + 'px' : '';
      if (hero.style.top !== top) hero.style.top = top;
    };
    const settle = () => {
      // Samsung can settle a few pixels past the target during reload.
      if (window.scrollY < offset + 6 && Math.abs(window.scrollY - offset) > .5 &&
          !root.hasAttribute('data-restoring-history')) {
        window.scrollTo({ top: offset, behavior: 'instant' });
      }
    };
    if (!restoring && !window.location.hash && (reload || window.scrollY === 0)) {
      window.scrollTo({ top: offset, behavior: 'instant' });
    }
    align();
    // Reload can restore exactly 48px before hydration, so scrollTo may
    // produce no event when the navigation first learns the new origin.
    window.dispatchEvent(new Event('homeoffsetchange'));
    window.addEventListener('scroll', align, { passive: true });
    window.addEventListener('scrollend', settle);
    return () => {
      window.removeEventListener('scroll', align);
      window.removeEventListener('scrollend', settle);
      delete root.dataset.homeOffset;
      hero.style.removeProperty('margin-top');
      hero.style.removeProperty('top');
    };
  }, []);

  return null;
}
