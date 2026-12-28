'use client';

import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { createPortal } from 'react-dom';
import { GoToTop as GoToTopIcon } from '@thatjoshguy/oneui-icons';
import { useSesl } from '../ThemeProvider';
import { compactScrollTop } from '../useSeslAppBar';
import { canAnimateList } from './ListMotion';

const IDLE_HIDE_MS = 1500;
const MIN_SCROLLABLE = 280;
const hasSiteButton = () => !/SamsungBrowser\//i.test(navigator.userAgent);
const subscribeNever = () => () => {};

export default function GoToTop() {
  const sesl = useSesl();
  const [visible, setVisible] = useState(false);
  const enabled = useSyncExternalStore(subscribeNever, hasSiteButton, () => false) && sesl;
  const button = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const target = button.current;
    if (!enabled || !target) return;
    let timer: ReturnType<typeof setTimeout>;
    let frame = 0;
    function stop() {
      cancelAnimationFrame(frame);
      frame = 0;
    }
    function update() {
      clearTimeout(timer);
      const scrollable = document.documentElement.scrollHeight - window.innerHeight > MIN_SCROLLABLE;
      const show = !frame && scrollable && window.scrollY > compactScrollTop();
      setVisible(show);
      if (show && document.activeElement !== target) timer = setTimeout(() => setVisible(false), IDLE_HIDE_MS);
    }
    function scrollToTop() {
      stop();
      document.getElementById('main-content')?.focus({ preventScroll: true });
      clearTimeout(timer);
      setVisible(false);
      const from = window.scrollY;
      const destination = Math.min(from, compactScrollTop());
      const start = performance.now();
      function step(now: number) {
        const progress = Math.min(1, Math.max(0, now - start) / 700);
        window.scrollTo({ top: destination + (from - destination) * (1 - progress) ** 4, behavior: 'instant' });
        frame = progress < 1 ? requestAnimationFrame(step) : 0;
      }
      if (canAnimateList()) frame = requestAnimationFrame(step);
      else window.scrollTo({ top: destination, behavior: 'instant' });
    }
    const controller = new AbortController();
    const options = { passive: true, signal: controller.signal };
    target.addEventListener('focus', update, options);
    target.addEventListener('blur', update, options);
    target.addEventListener('click', scrollToTop, options);
    let pending = 0;
    window.addEventListener('scroll', () => {
      if (!pending) pending = requestAnimationFrame(() => { pending = 0; update(); });
    }, options);
    for (const event of ['wheel', 'pointerdown', 'touchstart', 'keydown']) {
      window.addEventListener(event, stop, options);
    }
    return () => { controller.abort(); cancelAnimationFrame(pending); stop(); clearTimeout(timer); };
  }, [enabled]);

  if (!enabled) return null;
  return createPortal(<button ref={button} type="button" className="ui-go-to-top ui-surface-floating" data-visible={visible || undefined}
    data-hint aria-label="Back to top" tabIndex={visible ? 0 : -1} aria-hidden={!visible}>
    <GoToTopIcon data-icon-motion="top" size={24} color="currentColor" aria-hidden="true" />
  </button>, document.body);
}
