import { useEffect, useEffectEvent, type RefObject } from 'react';

/** Wait for the surface's own exit tracks, never for an animated child.
 * A re-open cancels the pending dismissal, including the safety timeout. */
export function useExitCompletion(
  ref: RefObject<HTMLElement | null>, closing: boolean, onComplete: () => void,
) {
  const complete = useEffectEvent(onComplete);
  useEffect(() => {
    if (!closing) return;
    const surface = ref.current;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    let done = false;
    let timer: ReturnType<typeof setTimeout>;
    const finish = () => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      complete();
    };
    const tracks = reduced.matches ? [] : surface?.getAnimations?.();
    if (tracks) {
      void Promise.allSettled(tracks.map(track => track.finished)).then(finish);
    }
    // Covers older browsers and animations interrupted by a hidden document.
    const duration = Math.max(0, ...(tracks ?? []).map(track => Number(track.effect?.getComputedTiming().endTime) || 0));
    timer = setTimeout(finish, Math.max(400, duration + 80));
    reduced.addEventListener('change', finish);
    return () => {
      done = true;
      clearTimeout(timer);
      reduced.removeEventListener('change', finish);
    };
  }, [closing, ref]);
}
