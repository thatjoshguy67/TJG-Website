'use client';

import { useEffect, useRef } from 'react';
import styles from './HomeActivity.module.css';

export default function ActivityLine({ children, title = false, inactive = false }: { children: string; title?: boolean; inactive?: boolean }) {
  const text = useRef<HTMLSpanElement>(null);
  const Tag = title ? 'strong' : 'span';

  useEffect(() => {
    if (inactive) return;
    const line = text.current!;
    const viewport = line.parentElement!;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    let visible = false;
    let animations: Animation[] = [];

    function stop() {
      animations.forEach(animation => animation.cancel());
      animations = [];
    }

    function update() {
      stop();
      if (!visible || reduced.matches) return;
      const distance = Math.ceil(line.getBoundingClientRect().width - viewport.getBoundingClientRect().width);
      if (distance <= 0) return;

      // Hold each end for two seconds and travel at 32 CSS pixels per second.
      const travel = Math.max(1000, distance / 32 * 1000);
      const duration = travel + 2000;
      // Each turn joins two one-second holds. Add the missing half on first view.
      const timing: KeyframeAnimationOptions = {
        duration, delay: 1000, fill: 'backwards', direction: 'alternate', iterations: Infinity,
      };
      const start = 1000 / duration;
      const fade = 240 / duration;
      const edges = (left: string, right: string) =>
        `linear-gradient(to right, ${left}, black 14px, black calc(100% - 14px), ${right})`;
      animations = [
        line.animate([
          { transform: 'translateX(0)', offset: 0 },
          { transform: 'translateX(0)', offset: start },
          { transform: `translateX(-${distance}px)`, offset: 1 - start },
          { transform: `translateX(-${distance}px)`, offset: 1 },
        ], timing),
        viewport.animate([
          { maskImage: edges('black', 'transparent'), offset: 0 },
          { maskImage: edges('black', 'transparent'), offset: start },
          { maskImage: edges('transparent', 'transparent'), offset: start + fade },
          { maskImage: edges('transparent', 'transparent'), offset: 1 - start - fade },
          { maskImage: edges('transparent', 'black'), offset: 1 - start },
          { maskImage: edges('transparent', 'black'), offset: 1 },
        ], timing),
      ];
    }

    const resize = new ResizeObserver(update);
    resize.observe(viewport);
    resize.observe(line);
    const visibility = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      update();
    });
    visibility.observe(viewport);
    reduced.addEventListener('change', update);
    return () => {
      stop();
      resize.disconnect();
      visibility.disconnect();
      reduced.removeEventListener('change', update);
    };
  }, [children, inactive]);

  return <Tag className={styles.line}><span ref={text}>{children}</span></Tag>;
}
