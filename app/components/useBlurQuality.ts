'use client';

import { useEffect, useMemo, useState } from 'react';
import { createBlurMonitor } from '../../lib/blurPerformance';
import { localPreferences } from '../../lib/browserStorage';

export type BlurQuality = { strength: number; adaptive: boolean };
export const defaultQuality: BlurQuality = { strength: 100, adaptive: true };

/** Sample during scrolling only. Keep automatic changes out of saved preferences. */
export function useBlurQuality(enabled: boolean) {
  const [quality, setQuality] = useState<BlurQuality>(() => {
    if (typeof window === 'undefined') return defaultQuality;
    const saved = Number(localPreferences.getItem('blurStrength'));
    return {
      strength: saved >= 25 && saved <= 100 ? saved : 100,
      adaptive: localPreferences.getItem('blurAdaptive') !== 'false',
    };
  });
  useEffect(() => {
    const root = document.documentElement;
    if (!enabled) return;
    root.style.setProperty('--blur-strength', String(quality.strength / 100));
    let frame = 0;
    let lastScroll = 0;
    let lastFrame = 0;
    if (!quality.adaptive) return () => { root.style.removeProperty('--blur-strength'); };
    const transparency = matchMedia('(prefers-reduced-transparency: reduce)');
    let monitor = createBlurMonitor();
    const sample = (now: number) => {
      frame = 0;
      if (now - lastScroll > 100 || document.hidden) {
        lastFrame = 0;
        monitor.idle();
        return;
      }
      if (lastFrame) {
        const change = monitor.frame(now, now - lastFrame);
        if (change === 'light') root.dataset.blurQuality = 'light';
        if (change === 'full') delete root.dataset.blurQuality;
      }
      lastFrame = now;
      frame = requestAnimationFrame(sample);
    };
    function scroll() {
      const now = performance.now();
      if (now - lastScroll > 100) {
        lastFrame = 0;
        monitor.idle();
      }
      lastScroll = now;
      if (!frame) frame = requestAnimationFrame(sample);
    }
    function stop() {
      window.removeEventListener('scroll', scroll, true);
      cancelAnimationFrame(frame);
      frame = lastFrame = 0;
      delete root.dataset.blurQuality;
    }
    function configure() {
      stop();
      monitor = createBlurMonitor();
      // Include horizontally scrolling artwork and nested settings lists.
      if (!transparency.matches) window.addEventListener('scroll', scroll, { passive: true, capture: true });
    }
    configure();
    transparency.addEventListener('change', configure);
    return () => {
      stop();
      transparency.removeEventListener('change', configure);
      root.style.removeProperty('--blur-strength');
    };
  }, [enabled, quality]);

  return useMemo(() => ({
    quality,
    save(next: BlurQuality) {
      localPreferences.setItem('blurStrength', String(next.strength));
      localPreferences.setItem('blurAdaptive', String(next.adaptive));
      setQuality(next);
    },
  }), [quality]);
}
