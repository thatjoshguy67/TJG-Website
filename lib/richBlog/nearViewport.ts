import { useCallback, useState } from 'react';

// Give the article a paint before starting heavyweight work. Once activated,
// keep the content mounted so scrolling back preserves input and focus.
export function whenNearViewport(target: Element, activate: () => void) {
  let observer: IntersectionObserver | undefined;
  let frame = requestAnimationFrame(() => {
    frame = requestAnimationFrame(() => {
      if (!('IntersectionObserver' in window)) return activate();
      observer = new IntersectionObserver(entries => {
        if (!entries.some(entry => entry.isIntersecting)) return;
        observer?.disconnect();
        activate();
      }, { rootMargin: '900px 0px' });
      observer.observe(target);
    });
  });
  return () => {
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
