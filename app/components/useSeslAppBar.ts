'use client';

import { useLayoutEffect, useState, type RefObject } from 'react';

import {
  appBarSnap, collapseRange, expandedHeight, stateFor, type SeslAppBarState,
} from '@thatjoshguy/oneui/composition';

export {
  appBarSnap, expandedHeight, stateFor, toolbarHeight, type AppBarPhase, type SeslAppBarState,
} from '@thatjoshguy/oneui/composition';

const SNAP_TOLERANCE = .5;

function heroOrigin(hero: HTMLElement | null) {
  if (!hero) return 0;
  // Ignore the temporary transform applied during page entry.
  const parent = hero.offsetParent;
  return parent ? parent.getBoundingClientRect().top + window.scrollY + parent.clientTop + hero.offsetTop : hero.offsetTop;
}

/** The first content position, before pulling down to expand the heading. */
export function compactScrollTop() {
  const hero = document.querySelector<HTMLElement>('.top-app-bar-hero[data-expandable]');
  const range = collapseRange(expandedHeight(window.innerHeight));
  return hero && range ? Math.round(heroOrigin(hero) + range) : 0;
}

/**
 * Scroll-linked SESL collapsing header. Opacity and parallax follow the scroll
 * position directly; only the end-of-scroll snap is animated (SINE_OUT_80).
 */
export function useSeslAppBar(enabled: boolean, heroRef: RefObject<HTMLElement | null>) {
  const [state, setState] = useState<SeslAppBarState | null>(null);

  useLayoutEffect(() => {
    if (!enabled) return;
    let frame = 0;
    let snapFrame = 0;
    let settleTimer: ReturnType<typeof setTimeout> | undefined;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let lifted = false;
    let sampleY = window.scrollY;
    let sampledAt = 0;
    let velocity = 0;
    let height = 0;
    let range = 0;
    const heroTop = () => heroOrigin(heroRef.current);
    const update = () => {
      const scroll = window.scrollY - heroTop();
      if (scroll <= 0 || scroll >= range) lifted = scroll > 0;
      const next = stateFor(scroll, height, range);
      setState(current => current && current.offset === next.offset && current.height === next.height && current.phase === next.phase ? current : next);
    };
    const cancelSnap = () => { cancelAnimationFrame(snapFrame); snapFrame = 0; };
    const resize = () => {
      cancelSnap();
      clearTimeout(settleTimer);
      height = expandedHeight(window.innerHeight);
      range = collapseRange(height);
      update();
    };
    const snap = () => {
      const top = heroTop();
      const offset = window.scrollY - top;
      if (snapFrame || range <= 0 || offset <= SNAP_TOLERANCE || offset >= range - SNAP_TOLERANCE) return;
      const plan = appBarSnap(offset, range, lifted, performance.now() - sampledAt < 180 ? velocity : 0);
      velocity = 0;
      sampledAt = 0;
      const target = top + plan.target;
      const from = window.scrollY;
      if (Math.abs(target - from) < .5) return;
      if (!plan.duration || reducedMotion.matches) { window.scrollTo({ top: target, behavior: 'instant' }); return; }
      const start = performance.now();
      // cubic-bezier(.17,.17,.2,1) sampled with a Newton solve for x(t) = progress.
      const ease = (p: number) => {
        let t = p;
        for (let i = 0; i < 6; i++) {
          const x = 3 * (1 - t) ** 2 * t * .17 + 3 * (1 - t) * t ** 2 * .2 + t ** 3 - p;
          const dx = 3 * (1 - t) ** 2 * .17 + 6 * (1 - t) * t * (.2 - .17) + 3 * t ** 2 * (1 - .2);
          if (Math.abs(dx) < 1e-6) break;
          t = Math.min(1, Math.max(0, t - x / dx));
        }
        return 3 * (1 - t) ** 2 * t * .17 + 3 * (1 - t) * t ** 2 + t ** 3;
      };
      const step = (now: number) => {
        const progress = Math.min(1, (now - start) / plan.duration);
        window.scrollTo({ top: from + (target - from) * ease(progress), behavior: 'instant' });
        snapFrame = progress < 1 ? requestAnimationFrame(step) : 0;
      };
      snapFrame = requestAnimationFrame(step);
    };
    const settle = () => { clearTimeout(settleTimer); settleTimer = setTimeout(snap, 140); };
    const onScroll = () => {
      // Ignore single jumps (history restoration, programmatic scrolling)
      // and never feed our own snap back into the next fling.
      const now = performance.now();
      const elapsed = now - sampledAt;
      velocity = !snapFrame && sampledAt && elapsed > 0 && elapsed < 90
        ? (window.scrollY - sampleY) * 1000 / elapsed : 0;
      sampleY = window.scrollY;
      sampledAt = snapFrame ? 0 : now;
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(update);
      if (!snapFrame && !('onscrollend' in window)) settle();
    };

    // Lay out the final hero before history restoration or a slide snapshot.
    resize();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('scrollend', snap);
    window.addEventListener('resize', resize, { passive: true });
    for (const type of ['wheel', 'touchstart', 'keydown', 'pointerdown'] as const) window.addEventListener(type, cancelSnap, { passive: true });
    return () => {
      cancelAnimationFrame(frame); cancelSnap(); clearTimeout(settleTimer);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('scrollend', snap);
      window.removeEventListener('resize', resize);
      for (const type of ['wheel', 'touchstart', 'keydown', 'pointerdown'] as const) window.removeEventListener(type, cancelSnap);
    };
  }, [enabled, heroRef]);

  return enabled ? state : null;
}
