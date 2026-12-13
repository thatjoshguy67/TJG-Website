'use client';

import { useEffect, useState } from 'react';
import { track } from '@vercel/analytics';
import { localPreferences } from '../../lib/browserStorage';
import { scrollToPostHeading } from '../../lib/postNavigation';

export function useReadingProgress(id: string, slug: string, enabled: boolean) {
  const [position, setPosition] = useState(0);
  const locationKey = 'blog:position:' + id;
  useEffect(() => {
    if (!enabled) return;
    const content = document.querySelector<HTMLElement>('.post-reading-content .body-text');
    if (!content) return;
    const previous = Number(localPreferences.getItem(locationKey));
    const update = () =>
      setPosition(previous > 0.05 && previous < 0.95 && !window.location.hash ? previous : 0);
    update();
    const bar = document.createElement('div');
    bar.className = 'article-reading-progress';
    bar.setAttribute('aria-hidden', 'true');
    document.body.appendChild(bar);
    let frame = 0;
    const draw = () => {
      frame = 0;
      const {top, bottom, height} = content.getBoundingClientRect();
      const progress = bottom <= innerHeight + 24 ? 1 : Math.max(0, Math.min(1, (100-top)/height));
      bar.style.transform = 'scaleX(' + (height ? progress : 0) + ')';
    };
    const paint = () => { if (!frame) frame = requestAnimationFrame(draw); };
    const observer = new ResizeObserver(paint);
    observer.observe(content);
    window.addEventListener('resize',paint);
    let timer = 0,
      finished = false;
    const measure = () => {
      clearTimeout(timer);
      timer = 0;
      const { top, bottom, height } = content.getBoundingClientRect();
      if (!height || top > 100) return;
      const fraction = (100 - top) / height;
      if (bottom <= window.innerHeight + 24) {
        localPreferences.removeItem(locationKey);
        setPosition(0);
        if (!finished) {
          finished = true;
          track('Article end reached', { slug });
        }
      } else if (fraction > 0.05) {
        localPreferences.setItem(locationKey, String(fraction));
        if (fraction >= previous) setPosition(0);
      }
    };
    const schedule = () => {
      paint();
      if (!timer) timer = window.setTimeout(measure, 350);
    };
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('pagehide', measure);
    return () => {
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('pagehide', measure);
      window.removeEventListener('resize',paint);
      observer.disconnect();
      cancelAnimationFrame(frame);
      bar.remove();
      if (timer && content.isConnected) measure();
      clearTimeout(timer);
    };
  }, [enabled, slug, locationKey]);
  return {
    position,
    resume: () => {
      const rect = document.querySelector('.post-reading-content .body-text')?.getBoundingClientRect();
      if (rect) scrollToPostHeading(null, window.scrollY + rect.top + position * rect.height - 100);
      setPosition(0);
    },
  };
}
