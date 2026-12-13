'use client';

import { useEffect, useRef, type RefObject } from 'react';
import { createPortal } from 'react-dom';

/** The thumb tracks the document. Only look up the index tip while scrubbing.
 * Use a native range for pointer capture, keyboard operation and accessibility. */
export default function FastScroller({ list, labels }: {
  list: RefObject<HTMLElement | null>; labels: string[];
}) {
  const track = useRef<HTMLInputElement>(null);
  const tip = useRef<HTMLOutputElement>(null);
  useEffect(() => {
    const range = track.current;
    const root = list.current;
    if (!range || !root) return;
    let frame = 0;
    let timeout = 0;
    const measure = () => {
      frame = 0;
      const max = document.documentElement.scrollHeight - innerHeight;
      range.hidden = max < 2 * innerHeight;
      range.value = String(Math.round(1000 * scrollY / Math.max(1, max)));
      if (range.hidden || scrollY <= 0) return;
      range.dataset.show = '';
      clearTimeout(timeout);
      timeout = window.setTimeout(() => { delete range.dataset.show; }, 1500);
    };
    const update = () => { if (!frame) frame = requestAnimationFrame(measure); };
    const observer = new ResizeObserver(update);
    observer.observe(root);
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    return () => {
      window.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
      observer.disconnect();
      cancelAnimationFrame(frame);
      clearTimeout(timeout);
    };
  }, [list]);

  return createPortal(<div className="ui-fast-scroll">
    <input ref={track} aria-label="Scroll articles" type="range" min={0} max={1000} defaultValue={0}
      aria-orientation="vertical" onInput={event => {
        const control = event.currentTarget;
        const items = list.current?.children;
        if (!items?.length || !tip.current) return;
        const top = control.valueAsNumber / 1000 * (document.documentElement.scrollHeight - innerHeight);
        const line = top - scrollY + 100;
        let low = 0, high = items.length - 1;
        while (low < high) {
          const mid = (low + high) >> 1;
          if (items[mid].getBoundingClientRect().bottom < line) low = mid + 1;
          else high = mid;
        }
        const label = labels[low] ?? '';
        tip.current.value = label;
        control.setAttribute('aria-valuetext', label);
        window.scrollTo({ top, behavior: 'instant' });
      }} />
    <output ref={tip} aria-hidden="true" />
  </div>, document.body);
}
