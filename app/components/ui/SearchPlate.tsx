'use client';

import { useEffect, useImperativeHandle, useLayoutEffect, useState, type InputHTMLAttributes, type ReactNode, type RefObject } from 'react';
import { searchFab } from '../../../lib/searchFab';
import { useSearchView } from './useSearchView';
import { useSesl } from '../ThemeProvider';
import SearchField from './SearchField';
import './SearchPlate.css';

interface SearchPlateProps {
  layout?: 'screen' | 'content';
  enabled?: boolean;
  semanticHint?: boolean;
  label: string;
  placeholder: string;
  suggestions?: string[];
  value: string;
  onChange: (value: string) => void;
  inputRef?: RefObject<HTMLInputElement | null>;
  inputProps?: InputHTMLAttributes<HTMLInputElement>;
  popup?: ReactNode;
  dismissRef?: RefObject<(() => void) | null>;
  hasActiveFilter?: boolean;
  onDismiss?: () => void;
  children?: ReactNode;
}

/** The edge FAB and expanding desktop field share a single input across breakpoints. */
export default function SearchPlate({
  layout = 'content', enabled = true, semanticHint = false, label, placeholder, suggestions, value, onChange, inputRef: fieldRef, inputProps, popup, dismissRef, hasActiveFilter, onDismiss, children,
}: SearchPlateProps) {
  const sesl = useSesl();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [mobileOpening, setMobileOpening] = useState(false);
  const [searchFocused, setSearchFocused] = useState(false);
  const [shortcutOpen, setShortcutOpen] = useState(false);
  const [hintIndex, setHintIndex] = useState(0);
  const visible = enabled || shortcutOpen;
  const openMobile = () => { setMobileOpen(true); setMobileOpening(true); };
  const { inputRef, anchorRef, searchBarRef, fabState, collapse, onBlur, mobile } = useSearchView({
    visible, inputRef: fieldRef, onOpen: openMobile,
    expanded: mobileOpen || searchFocused, hasSearch: !!value.trim() || !!hasActiveFilter,
    onClose() {
      setMobileOpen(false);
      setMobileOpening(false);
      setShortcutOpen(false);
      if (suggestions) setHintIndex(i => i + 1);
      onDismiss?.();
    },
    onShortcut() {
      setShortcutOpen(true);
      if (mobile) openMobile();
    },
  });

  useImperativeHandle(dismissRef, () => collapse, [collapse]);

  useEffect(() => {
    if (!shortcutOpen || mobile) return;
    inputRef.current?.focus({ preventScroll: true });
    inputRef.current?.select();
  }, [shortcutOpen, mobile, inputRef]);

  useLayoutEffect(() => {
    if (!mobileOpen) return;
    const bar = searchBarRef.current;
    if (!bar) return;
    let cancelled = false;

    const focusAfterExpansion = async () => {
      // Read layout to start the CSS transition before checking its completion.
      // Recheck after cancellation: rotating/resizing can replace a transition.
      while (!cancelled) {
        void bar.offsetWidth;
        const animations = bar.getAnimations().filter(animation =>
          animation.playState !== 'finished' && animation instanceof CSSTransition &&
          ['width', 'padding-left', 'padding-right', 'column-gap'].includes(animation.transitionProperty));
        if (!animations.length) break;
        await Promise.allSettled(animations.map(animation => animation.finished));
      }
      if (cancelled) return;
      setMobileOpening(false);
      inputRef.current?.focus({ preventScroll: true });
    };
    void focusAfterExpansion();
    return () => {
      cancelled = true;
    };
  }, [mobileOpen, inputRef, searchBarRef]);

  useEffect(() => {
    if (fabState === 'closed' && mobileOpen) searchFab.open();
  }, [fabState, mobileOpen]);

  const hidden = fabState === 'closed' || fabState === 'closing';
  const count = suggestions?.length ?? 0;
  // Keep the clock on the plate so rotating a hint doesn't rebuild results.
  // Restart the interval on focus so there's time to accept the current hint.
  useEffect(() => {
    if (!visible || hidden || value || count < 2) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    let timer: number | undefined;
    const sync = () => {
      window.clearInterval(timer);
      if (!document.hidden && !reduced.matches) {
        timer = window.setInterval(() => setHintIndex(i => (i + 1) % count), 5000);
      }
    };
    sync();
    reduced.addEventListener('change', sync);
    document.addEventListener('visibilitychange', sync);
    return () => {
      window.clearInterval(timer);
      reduced.removeEventListener('change', sync);
      document.removeEventListener('visibilitychange', sync);
    };
  }, [visible, hidden, value, count, searchFocused, suggestions]);

  if (!visible) return null;
  const suggestion = count && !value ? suggestions?.[hintIndex % count] : undefined;
  return (
    <div ref={anchorRef} className="post-search-anchor" data-search-layout={layout} data-shortcut-open={shortcutOpen}
      data-fab-handoff={fabState === 'closing' ? 'open' : fabState}>
      <div className="post-search-positioner">
        <div className="post-search-field" data-mobile-open={mobileOpen} data-mobile-opening={mobileOpening}
          onBlur={onBlur} onKeyDown={event => {
            if (event.key !== 'Escape' || event.nativeEvent.isComposing || event.defaultPrevented) return;
            event.preventDefault();
            collapse();
          }}>
          {popup}
          <div ref={searchBarRef} className="post-search-bar" aria-hidden={hidden || undefined}>
            <SearchField variant="post" inputRef={inputRef} inputProps={inputProps}
              label={label} placeholder={placeholder} suggestion={suggestion} value={value} onChange={onChange}
              semanticHint={semanticHint} hidden={hidden} opening={mobileOpening} onFocusChange={setSearchFocused}>
              {children}
            </SearchField>
          </div>
        </div>
        {!sesl && <button type="button" className="post-search-open" aria-label="Open post search"
          aria-expanded={mobileOpen || searchFocused} onClick={openMobile} />}
      </div>
    </div>
  );
}
