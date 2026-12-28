'use client';

import { useLayoutEffect, useState, type RefObject } from 'react';

/** Expanded-height proportion by full window height (SESL 9.5 AppBar height helper). */
const HEIGHT_PROPORTIONS: ReadonlyArray<[minHeight: number, proportion: number]> = [
  [1690, .2], [1400, .22], [1200, .25], [960, .29], [830, .33], [780, .35], [750, .365],
  [700, .395], [655, .42], [616, .44], [580, .48], [545, .51], [441, .63],
];
/** Expanded titles fade out by .36465H; the compact title fades in from .35H to .5931H. */
const EXTENDED_FADE_END = .36465;
const COMPACT_FADE_START = .35;
const COMPACT_FADE_RANGE = .2431;
/** Positive velocity collapses the bar. The browser has already applied
 * momentum by scrollend, so only use a recent gesture to break a tie. */
export function appBarSnap(offset: number, range: number, lifted: boolean, velocity: number) {
  const speed = Math.abs(velocity);
  const collapse = speed > 300 ? velocity > 0 : offset > range * (lifted ? .52 : .43);
  const target = collapse ? range : 0;
  const duration = Math.abs(target - offset) < 10 || speed >= 2000 ? 0
    : speed ? Math.min(450, Math.max(250, (3000 - speed) * .4)) : 250;
  return { target, duration };
}

/** floating: the header has scrolled away; only the floating controls remain (SESL 9.5). */
export type AppBarPhase = 'expanded' | 'collapsing' | 'collapsed' | 'floating';
export type SeslAppBarState = { height: number; offset: number; extendedAlpha: number; compactAlpha: number; phase: AppBarPhase };

const clamp01 = (value: number) => Math.min(1, Math.max(0, value));
/** Compact toolbar host including top padding: 56dp, or 64dp from 441dp tall. */
export const toolbarHeight = (viewportHeight: number) => viewportHeight >= 441 ? 64 : 56;
export function expandedHeight(viewportHeight: number) {
  const proportion = HEIGHT_PROPORTIONS.find(([min]) => viewportHeight >= min)?.[1] ?? 0;
  return Math.trunc(viewportHeight * proportion);
}

// Keep the first section just below the existing 48px controls. The
// decorative edge fade extends farther down than the toolbar itself.
const COMPACT_EDGE = 80;
const SNAP_TOLERANCE = .5;

function heroOrigin(hero: HTMLElement | null) {
  if (!hero) return 0;
  // Ignore the temporary transform applied during page entry.
  const parent = hero.offsetParent;
  return parent ? parent.getBoundingClientRect().top + window.scrollY + parent.clientTop + hero.offsetTop : hero.offsetTop;
}

const collapseRange = (height: number) => Math.max(0, height - COMPACT_EDGE);

/** The first content position, before pulling down to expand the heading. */
export function compactScrollTop() {
  const hero = document.querySelector<HTMLElement>('.top-app-bar-hero[data-expandable]');
  const range = collapseRange(expandedHeight(window.innerHeight));
  return hero && range ? Math.round(heroOrigin(hero) + range) : 0;
}

export function stateFor(scrollY: number, height: number, collapsedAt: number): SeslAppBarState {
  if (!height) return { height: 0, offset: 0, extendedAlpha: 0, compactAlpha: 1, phase: 'collapsed' };
  const offset = scrollY <= SNAP_TOLERANCE ? 0 : Math.min(height, scrollY);
  if (scrollY > collapsedAt + SNAP_TOLERANCE) return { height, offset: height, extendedAlpha: 0, compactAlpha: 0, phase: 'floating' };
  if (offset >= collapsedAt - SNAP_TOLERANCE) return { height, offset, extendedAlpha: 0, compactAlpha: 1, phase: 'collapsed' };
  const fadeStart = COMPACT_FADE_START * height;
  const fadeEnd = Math.min(collapsedAt, fadeStart + COMPACT_FADE_RANGE * height);
  return {
    height, offset,
    extendedAlpha: clamp01(1 - offset / (EXTENDED_FADE_END * height)),
    compactAlpha: clamp01((offset - fadeStart) / Math.max(1, fadeEnd - fadeStart)),
    phase: offset > 0 ? 'collapsing' : 'expanded',
  };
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
