import { useEffect, useEffectEvent, type RefObject } from 'react';

const layers: HTMLElement[] = [];

/** Mirror native dialog dismissal for non-modal surfaces, without history entries. */
export function useOverlayDismiss(open: boolean, ref: RefObject<HTMLElement | null>, dismiss: () => void) {
  const close = useEffectEvent(dismiss);
  useEffect(() => {
    const layer = ref.current;
    if (!open || !layer) return;
    layers.push(layer);
    const topmost = () => {
      const modal = document.querySelector('dialog[open]');
      return layers.at(-1) === layer && (!modal || modal.contains(layer));
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || event.defaultPrevented || event.isComposing || !topmost()) return;
      event.preventDefault();
      close();
    };
    const Watcher = (window as Window & { CloseWatcher?: new () => EventTarget & { destroy(): void } }).CloseWatcher;
    const watcher = Watcher && new Watcher();
    watcher?.addEventListener('close', () => { if (topmost()) close(); });
    window.addEventListener('keydown', escape);
    return () => {
      watcher?.destroy();
      window.removeEventListener('keydown', escape);
      layers.splice(layers.indexOf(layer), 1);
    };
  }, [open, ref]);
}
