'use client';

import { useEffect, useEffectEvent, useLayoutEffect, useRef, useSyncExternalStore, type RefObject } from 'react';
import { searchFab, useSearchFab } from '../../../lib/searchFab';
import { useSesl } from '../ThemeProvider';
import { useExitCompletion } from './useExitCompletion';
import { followSearchViewport } from './searchViewport';

const mobileQuery = '(max-width: 699px)';
function subscribe(update: () => void) {
  const query = window.matchMedia(mobileQuery);
  query.addEventListener('change', update);
  return () => query.removeEventListener('change', update);
}

type Options = {
  inputRef?: RefObject<HTMLInputElement | null>;
  inline?: boolean;
  editing?: boolean;
  visible?: boolean;
  onOpen?: () => void;
  onClose?: () => void;
  onShortcut?: () => void;
};

/** Shared IME, shortcut and FAB ownership. Preserve the query when closing,
 * like Twidget's floating search. A modal temporarily owns Back and focus. */
export function useSearchView({ inputRef: fieldRef, inline, editing, visible = true, onOpen, onClose, onShortcut }: Options) {
  const localRef = useRef<HTMLInputElement>(null);
  const inputRef = fieldRef ?? localRef;
  const anchorRef = useRef<HTMLDivElement>(null);
  const searchBarRef = useRef<HTMLDivElement>(null);
  const mobile = useSyncExternalStore(subscribe, () => window.matchMedia(mobileQuery).matches, () => false);
  const fabMode = useSesl() && !inline && mobile;
  const { open, closing } = useSearchFab();
  const fabState = !fabMode ? undefined : closing ? 'closing' : open ? 'open' : 'closed';

  useLayoutEffect(() => {
    const anchor = anchorRef.current;
    if (visible && anchor && !inline) return followSearchViewport(anchor);
  }, [inline, visible]);

  const focus = useEffectEvent(() => {
    // Snapshot the button before focus expands the compact rail. Use its
    // layout size so the press recoil doesn't change the starting diameter.
    const anchor = anchorRef.current;
    if (anchor?.classList.contains('floating-search-anchor')) {
      const button = document.querySelector<HTMLElement>('.mobile-search-fab');
      if (button) {
        const rect = button.getBoundingClientRect();
        const width = button.offsetWidth;
        const bounds = anchor.getBoundingClientRect();
        const rtl = getComputedStyle(anchor).direction === 'rtl';
        const start = rtl ? bounds.left + width / 2 : bounds.right - width / 2;
        anchor.style.setProperty('--fab-start-x', rect.left + rect.width / 2 - start + 'px');
        anchor.style.setProperty('--fab-start-size', width + 'px');
      }
    }
    onOpen?.();
    // Synchronous with the tap so mobile browsers can show the keyboard.
    inputRef.current?.focus({ preventScroll: true });
  });
  useLayoutEffect(() => {
    if (!fabMode) return;
    if (!visible) return searchFab.suppress();
    return searchFab.register(() => focus());
  }, [fabMode, visible]);

  function collapse() {
    if (editing || !fabMode || !open || closing) return;
    searchFab.startClosing();
    onClose?.();
    inputRef.current?.blur();
  }
  useExitCompletion(searchBarRef, fabMode && closing, () => {
    if (searchFab.getState().closing) searchFab.close();
  });

  const dismiss = useEffectEvent(collapse);
  useEffect(() => {
    if (fabState !== 'open' || editing) return;
    // CloseWatcher lets Android Back dismiss search without fake history entries.
    const Watcher = (window as Window & { CloseWatcher?: new () => EventTarget & { destroy(): void } }).CloseWatcher;
    const watcher = Watcher && new Watcher();
    watcher?.addEventListener('close', () => dismiss());
    const viewport = window.visualViewport;
    const keyboardVisible = () => !!viewport && viewport.scale <= 1.01 &&
      document.documentElement.clientHeight - viewport.height > 120;
    let raised = keyboardVisible();
    const resize = () => {
      const wasRaised = raised;
      raised = keyboardVisible();
      if (wasRaised && !raised && document.hasFocus() && viewport?.scale === 1) dismiss();
    };
    viewport?.addEventListener('resize', resize);
    return () => {
      watcher?.destroy();
      viewport?.removeEventListener('resize', resize);
    };
  }, [fabState, editing]);

  const shortcut = useEffectEvent((event: KeyboardEvent) => {
    if (editing || event.defaultPrevented || event.isComposing || event.repeat || event.altKey || event.shiftKey ||
        document.querySelector('dialog[open]')) return;
    if (event.key === 'Escape' && fabState === 'open') {
      event.preventDefault();
      collapse();
      return;
    }
    if (!(event.metaKey || event.ctrlKey) || event.key.toLowerCase() !== 'k') return;
    event.preventDefault();
    const input = inputRef.current;
    if (input && input === document.activeElement) {
      collapse();
      input.blur();
      return;
    }
    onShortcut?.();
    if (fabMode) searchFab.open();
    else input?.focus({ preventScroll: true });
    input?.select();
  });
  useEffect(() => {
    const handle = (event: KeyboardEvent) => shortcut(event);
    window.addEventListener('keydown', handle);
    return () => window.removeEventListener('keydown', handle);
  }, []);

  return { inputRef, anchorRef, searchBarRef, mobile, fabState, collapse };
}
