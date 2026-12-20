'use client';

import { useEffect, useLayoutEffect, useRef, useState, type InputHTMLAttributes, type ReactNode, type RefObject } from 'react';
import { searchFab } from '../../../lib/searchFab';
import { useSearchView } from './useSearchView';
import { useSesl } from '../ThemeProvider';
import SearchShortcutChip from '../SearchShortcutChip';
import { SearchIcon, SearchClearIcon } from './SearchIcons';
import './SearchPlate.css';

interface SearchPlateProps {
  enabled?: boolean;
  semanticHint?: boolean;
  label: string;
  placeholder: string;
  value: string;
  onChange: (value: string) => void;
  inputRef?: RefObject<HTMLInputElement | null>;
  inputProps?: InputHTMLAttributes<HTMLInputElement>;
  popup?: ReactNode;
  children?: ReactNode;
}

/** The edge FAB and expanding desktop field share a single input across breakpoints. */
export default function SearchPlate({
  enabled = true, semanticHint = false, label, placeholder, value, onChange, inputRef: fieldRef, inputProps, popup, children,
}: SearchPlateProps) {
  const sesl = useSesl();
  const positionerRef = useRef<HTMLDivElement>(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [mobileOpening, setMobileOpening] = useState(false);
  const [searchFocused, setSearchFocused] = useState(false);
  const [shortcutOpen, setShortcutOpen] = useState(false);
  const [typed, setTyped] = useState(Boolean(value));
  const visible = enabled || shortcutOpen;
  const openMobile = () => { setMobileOpen(true); setMobileOpening(true); };
  const dismiss = () => { setMobileOpen(false); setMobileOpening(false); setShortcutOpen(false); };
  const { inputRef, anchorRef, searchBarRef, fabState, collapse, mobile } = useSearchView({
    visible, inputRef: fieldRef, onOpen: openMobile, onClose: dismiss,
    onShortcut() {
      setShortcutOpen(true);
      if (mobile) openMobile();
    },
  });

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

    const onPointerDown = (event: PointerEvent) => {
      if (event.target instanceof Node && !positionerRef.current?.contains(event.target)) dismiss();
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') { event.preventDefault(); dismiss(); }
    };
    document.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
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
      document.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [mobileOpen, inputRef, searchBarRef]);

  useEffect(() => {
    if (fabState === 'closed' && mobileOpen) searchFab.open();
  }, [fabState, mobileOpen]);

  if (!visible) return null;

  const hidden = fabState === 'closed' || fabState === 'closing';
  const input = (
    <input
      ref={inputRef}
      type="text"
      role="searchbox"
      {...inputProps}
      className="post-search-input"
      tabIndex={mobileOpening || hidden ? -1 : undefined}
      placeholder={placeholder}
      aria-label={label}
      aria-keyshortcuts="Meta+k Control+k"
      title={label}
      onFocus={event => { setSearchFocused(true); inputProps?.onFocus?.(event); }}
      onBlur={event => { setSearchFocused(false); inputProps?.onBlur?.(event); }}
      value={value}
      onChange={event => {
        if (semanticHint && event.target.value) setTyped(true);
        onChange(event.target.value);
      }}
    />
  );
  return (
    <div ref={anchorRef} className="post-search-anchor" data-shortcut-open={shortcutOpen}
      data-fab-handoff={fabState === 'closing' ? 'open' : fabState}>
      <div ref={positionerRef} className="post-search-positioner">
        <div className="post-search-field" data-mobile-open={mobileOpen} data-mobile-opening={mobileOpening}
          onBlur={event => {
            if (event.currentTarget.contains(event.relatedTarget)) return;
            collapse();
            dismiss();
          }}>
          {popup}
          <div ref={searchBarRef} className="post-search-bar" aria-hidden={hidden || undefined}
            onKeyDown={event => {
              if (event.key !== 'Escape' || event.nativeEvent.isComposing) return;
              event.preventDefault();
              if (event.target instanceof HTMLElement) event.target.blur();
            }}>
            <SearchIcon className="post-search-icon" />
            {sesl && semanticHint ? <span className="ui-search-editor">
              {searchFocused && !value && placeholder && (
                <span className="ui-search-hint" data-typed={typed || undefined} aria-hidden="true">
                  <span data-text={placeholder}>{placeholder}</span>
                </span>
              )}
              {input}
            </span> : input}
            <SearchShortcutChip focused={searchFocused} />
            {children}
            {value && <button type="button" className="post-search-clear" aria-label="Clear search"
              tabIndex={hidden ? -1 : undefined}
              onMouseDown={event => event.preventDefault()}
              onClick={() => {
                onChange('');
                inputRef.current?.focus({ preventScroll: true });
              }}>
              {sesl ? <SearchClearIcon /> : <svg data-icon-motion="close" width="14" height="14" viewBox="0 0 24 24" fill="none"
                stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
                <path d="M18 6 6 18M6 6l12 12" />
              </svg>}
            </button>}
          </div>
        </div>
        {!sesl && <button type="button" className="post-search-open" aria-label="Open post search"
          aria-expanded={mobileOpen || searchFocused} onClick={openMobile} />}
      </div>
    </div>
  );
}
