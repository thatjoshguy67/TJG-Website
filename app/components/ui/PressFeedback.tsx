'use client';

import { useEffect } from 'react';

const PRESSABLE = [
  '.ui-row-interactive', '.ui-button', '.ui-chip', '.ui-menu-item', '.ui-dialog-button', '.ui-recoil', '.ui-switch',
  '.mobile-search-fab', 'a.list', 'button.list', 'label.list', '.blog-button', '.top-app-bar-icon', '.story-card', '.design-project-card',
  '.shop-product-card', '.blog-card-container', '.role-card', '.publication-item', '.media-card', '.mobile-nav-tab',
].join(', ');
/** A quick tap still shows its pressed state for this long, as in One UI. */
const MIN_PRESS_MS = 150;

/**
 * Adds `.is-pressed` for at least MIN_PRESS_MS so the recoil and highlight are visible
 * on fast taps, where :active alone ends before the next frame. A press on a nested
 * switch belongs to the switch, not its row.
 */
export default function PressFeedback() {
  useEffect(() => {
    let pressed: HTMLElement | null = null;
    let startedAt = 0;
    const releases = new Map<HTMLElement, ReturnType<typeof setTimeout>>();
    const stopRelease = (element: HTMLElement) => {
      clearTimeout(releases.get(element));
      releases.delete(element);
    };
    const clear = (element: HTMLElement) => element.classList.remove('is-pressed');
    const release = () => {
      const element = pressed;
      if (!element) return;
      pressed = null;
      const remaining = MIN_PRESS_MS - (performance.now() - startedAt);
      if (remaining <= 0) return clear(element);
      releases.set(element, setTimeout(() => {
        releases.delete(element);
        clear(element);
      }, remaining));
    };
    const down = (event: PointerEvent) => {
      if (!event.isPrimary || event.button !== 0) return;
      const element = (event.target as Element | null)?.closest<HTMLElement>(PRESSABLE);
      if (!element || element.matches(':disabled, [aria-disabled="true"]')) return;
      stopRelease(element);
      if (pressed && pressed !== element) clear(pressed);
      pressed = element;
      startedAt = performance.now();
      element.classList.add('is-pressed');
    };
    const cancel = () => {
      if (pressed) clear(pressed);
      pressed = null;
      releases.forEach((timer, element) => { clearTimeout(timer); clear(element); });
      releases.clear();
    };
    document.addEventListener('pointerdown', down, { passive: true });
    document.addEventListener('pointerup', release, { passive: true });
    document.addEventListener('pointercancel', cancel, { passive: true });
    window.addEventListener('blur', cancel);
    return () => {
      cancel();
      document.removeEventListener('pointerdown', down);
      document.removeEventListener('pointerup', release);
      document.removeEventListener('pointercancel', cancel);
      window.removeEventListener('blur', cancel);
    };
  }, []);
  return null;
}
