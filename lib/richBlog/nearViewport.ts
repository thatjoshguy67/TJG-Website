import { useCallback, useState } from 'react';

// Give the article a paint before starting heavyweight work. Once activated,
// keep the content mounted so scrolling back preserves input and focus.
export function whenNearViewport(
  target: Element,
  activate: () => void,
  { dwellMs = 0, threshold = 0, rootMargin = '900px 0px' } = {},
) {
  let observer: IntersectionObserver | undefined;
  let pending = 0;
  const start = () => {
    observer?.disconnect();
    activate();
  };
  // Sample only while a deferred embed is visible. Slow reading can start
  // the provider, but a sustained swipe should not start it halfway through.
  const waitForReading = () => {
    const y = window.scrollY;
    pending = window.setTimeout(() => {
      if (Math.abs(window.scrollY - y) > dwellMs) waitForReading();
      else start();
    }, dwellMs);
  };
  let frame = requestAnimationFrame(() => {
    frame = requestAnimationFrame(() => {
      if (!('IntersectionObserver' in window)) return activate();
      observer = new IntersectionObserver(entries => {
        // A fast fling can cross the entire preload margin between callbacks.
        // Only the final intersection state matters for deferred providers.
        clearTimeout(pending);
        const latest = entries.at(-1);
        if (!latest?.isIntersecting || latest.intersectionRatio < threshold) return;
        if (dwellMs) waitForReading();
        else start();
      }, { rootMargin, threshold });
      observer.observe(target);
    });
  });
  return () => {
    clearTimeout(pending);
    cancelAnimationFrame(frame);
    observer?.disconnect();
  };
}

export function useNearViewport() {
  const [ready, setReady] = useState(false);
  const ref = useCallback((element: HTMLDivElement | null) => {
    if (element) return whenNearViewport(element, () => setReady(true));
  }, []);
  return { ref, ready };
}
