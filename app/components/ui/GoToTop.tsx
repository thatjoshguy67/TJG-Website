'use client';

import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { createPortal } from 'react-dom';
import { GoToTop as GoToTopIcon } from '@thatjoshguy/oneui-icons';
import { useSesl } from '../ThemeProvider';

/** SeslGoToTopController: hide 1500ms after scrolling stops. */
const IDLE_HIDE_MS = 1500;
/** Pages shorter than this extra scroll distance never show the button. */
const MIN_SCROLLABLE = 280;
// Samsung Internet already supplies this affordance.
const hasSiteButton = () => !/SamsungBrowser\//i.test(navigator.userAgent);
const subscribeNever = () => () => {};

/** SESL go-to-top: a 40dp floating circle shown while scrolling a long page. */
export default function GoToTop() {
  const sesl = useSesl();
  const [visible, setVisible] = useState(false);
  const enabled = useSyncExternalStore(subscribeNever, hasSiteButton, () => false) && sesl;
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => {
    if (!enabled) return;
    const onScroll = () => {
      const scrollable = document.documentElement.scrollHeight - window.innerHeight > MIN_SCROLLABLE;
      clearTimeout(timer.current);
      if (!scrollable || window.scrollY <= 0) { setVisible(false); return; }
      setVisible(true);
      timer.current = setTimeout(() => setVisible(false), IDLE_HIDE_MS);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => { clearTimeout(timer.current); window.removeEventListener('scroll', onScroll); };
  }, [enabled]);

  if (!enabled) return null;
  return createPortal(<button type="button" className="ui-go-to-top ui-surface-floating" data-visible={visible || undefined}
    data-hint aria-label="Back to top" tabIndex={visible ? 0 : -1} aria-hidden={!visible}
    onFocus={() => { clearTimeout(timer.current); setVisible(true); }}
    onClick={() => {
      const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
      (document.querySelector<HTMLElement>('main h1, #main-content') ?? document.body).focus?.({ preventScroll: true });
    }}>
    <GoToTopIcon size={24} color="currentColor" aria-hidden="true" />
  </button>, document.body);
}
