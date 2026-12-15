'use client';

import { useEffect } from 'react';

const PRESSABLE = [
  '.ui-row-interactive', '.ui-button', '.ui-chip', '.ui-menu-item', '.ui-dialog-button', '.ui-recoil', '.ui-switch',
  '.nav-icon-container', '.nav-icon-container-selected', '.project-app-card-action', '.ui-subtabs button', '.ui-go-to-top',
  '.mobile-search-fab', 'a.list', 'button.list', 'label.list', '.blog-button', '.top-app-bar-icon', '.story-card', '.design-project-card',
  '.shop-product-card', '.blog-card-container', '.role-card', '.publication-item', '.media-card', '.mobile-nav-tab',
].join(', ');
const LIST_ROWS = '.ui-row:not(.ui-split), .list:not(.blog-index-card, .word-counter)';
/** A quick tap still shows its pressed state for this long, as in One UI. */
const MIN_PRESS_MS = 150;

/**
 * Adds `.is-pressed` for at least MIN_PRESS_MS so the recoil and highlight are visible
 * on fast taps, where :active alone ends before the next frame. A press on a nested
 * switch belongs to the switch, not its row.
 */
export default function PressFeedback({ sesl, flexEffects }: { sesl: boolean; flexEffects: boolean }) {
  useEffect(() => {
    const targets = [sesl && PRESSABLE, flexEffects && LIST_ROWS].filter(Boolean).join(', ');
    let pressed: HTMLElement | null = null;
    let startedAt = 0;
    let pointer: { id: number; x: number; y: number } | null = null;
    let key: string | null = null;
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
    const start = (target: EventTarget | null) => {
      if (!(target instanceof Element)) return;
      const element = target.closest<HTMLElement>(targets);
      if (!element || target.closest(':disabled, [disabled], [aria-disabled="true"], [inert]')) return;
      if (element.matches('label:has(:disabled)') || (!sesl && target.closest('.switch'))) return;
      const nested = target.closest('a[href],button,[role=button]');
      if (nested && nested !== element && element.contains(nested)) return;
      stopRelease(element);
      pressed = element;
      startedAt = performance.now();
      element.classList.add('is-pressed');
    };
    const reset = () => {
      pointer = null;
      key = null;
      document.removeEventListener('pointermove', move);
      if (pressed) clear(pressed);
      pressed = null;
    };
    const move = (event: PointerEvent) => {
      if (event.pointerId !== pointer?.id) return;
      if (Math.hypot(event.clientX - pointer.x, event.clientY - pointer.y) > 10) reset();
    };
    const down = (event: PointerEvent) => {
      if (!event.isPrimary || event.button !== 0) return;
      reset();
      start(event.target);
      if (!pressed) return;
      pointer = { id: event.pointerId, x: event.clientX, y: event.clientY };
      document.addEventListener('pointermove', move, { passive: true });
    };
    const up = (event: PointerEvent) => {
      if (pointer?.id !== event.pointerId) return;
      release();
      reset();
    };
    const keyDown = (event: KeyboardEvent) => {
      if (event.repeat || event.isComposing || event.altKey || event.ctrlKey || event.metaKey ||
          !(event.target instanceof Element) || ![' ', 'Enter'].includes(event.key)) return;
      if (!event.target.matches('button, [role=button], input[type=checkbox], input[type=radio], a[href]') ||
          (event.key === ' ' && event.target.matches('a[href]'))) return;
      reset();
      key = event.key;
      start(event.target);
    };
    const keyUp = (event: KeyboardEvent) => {
      if (key !== event.key) return;
      release();
      reset();
    };
    const cancel = () => {
      reset();
      releases.forEach((timer, element) => { clearTimeout(timer); clear(element); });
      releases.clear();
    };
    document.addEventListener('pointerdown', down, { passive: true });
    document.addEventListener('pointerup', up, { passive: true });
    document.addEventListener('pointercancel', cancel, { passive: true });
    document.addEventListener('keydown', keyDown, true);
    document.addEventListener('keyup', keyUp, true);
    window.addEventListener('blur', cancel);
    return () => {
      cancel();
      document.removeEventListener('pointerdown', down);
      document.removeEventListener('pointerup', up);
      document.removeEventListener('pointercancel', cancel);
      document.removeEventListener('keydown', keyDown, true);
      document.removeEventListener('keyup', keyUp, true);
      window.removeEventListener('blur', cancel);
    };
  }, [sesl, flexEffects]);
  return null;
}
