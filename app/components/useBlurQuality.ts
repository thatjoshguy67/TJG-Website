'use client';

import { useEffect, useState } from 'react';
import { localPreferences } from '../../lib/browserStorage';

export type BlurQuality = { strength: number; adaptive: boolean };
export const defaultQuality: BlurQuality = { strength: 100, adaptive: true };

/** Sample only during active scrolling. After two sustained slow runs cap
 * the radius for this session. Never infer performance from a user agent. */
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
    let slow = 0;
    let samples = 0;
    let strikes = 0;
    const sample = (now: number) => {
      frame = 0;
      if (now - lastScroll > 100 || document.hidden) {
        lastFrame = slow = samples = 0;
        return;
      }
      if (lastFrame && now - lastFrame > 32) slow++;
      lastFrame = now;
      if (++samples === 16) {
        strikes = slow >= 8 ? strikes + 1 : 0;
        slow = samples = 0;
        if (strikes >= 2) {
          root.dataset.blurQuality = 'light';
          window.removeEventListener('scroll', scroll);
          return;
        }
      }
      frame = requestAnimationFrame(sample);
    };
    function scroll() {
      lastScroll = performance.now();
      if (!frame) frame = requestAnimationFrame(sample);
    }
    if (quality.adaptive && quality.strength > 50 && !matchMedia('(prefers-reduced-transparency: reduce)').matches) {
      window.addEventListener('scroll', scroll, { passive: true });
    }
    return () => {
      window.removeEventListener('scroll', scroll);
      cancelAnimationFrame(frame);
      root.style.removeProperty('--blur-strength');
      delete root.dataset.blurQuality;
    };
  }, [enabled, quality]);

  function save(next: BlurQuality) {
    localPreferences.setItem('blurStrength', String(next.strength));
    localPreferences.setItem('blurAdaptive', String(next.adaptive));
    setQuality(next);
  }
  return { quality, save };
}
