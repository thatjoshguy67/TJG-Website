"use client";

import { useEffect, useRef, useState } from 'react';
import { Add, ArrowLeft, ArrowRight, Close, Minus, Open } from '@thatjoshguy/oneui-icons';
import { isArticleImage as eligible } from '../../lib/articleImages';
import { safeContentHref } from '../../lib/contentUrls';
import { Filmstrip } from './ui/oneui/MediaControls';
import './ui/oneui/media.css';
import { useLightboxGestures } from './useLightboxGestures';
import { usePathname } from 'next/navigation';

type LightboxItem = { src: string; thumbnail: string; alt: string; caption: string };

export default function LightboxClient() {
  const pathname = usePathname();
  const dialog = useRef<HTMLDialogElement>(null);
  const trigger = useRef<HTMLElement | null>(null);
  const [items, setItems] = useState<LightboxItem[]>([]);
  const [index, setIndex] = useState(0);
  const [open, setOpen] = useState(false);
  const [status, setStatus] = useState<'loading' | 'ready' | 'failed'>('loading');
  const close = () => setOpen(false);
  const select = (direction: number) => {
    if (items.length < 2) return;
    setStatus('loading');
    setIndex(current => (current + direction + items.length) % items.length);
  };
  const { stage, image, handlers, view, zoom, reset, pan, canZoomIn } = useLightboxGestures(select, close);
  const move = (direction: number) => {
    reset();
    select(direction);
  };

  useEffect(() => {
    const scope = document.getElementById('main-content');
    if (!scope) return;
    const images = () => Array.from(scope.querySelectorAll<HTMLImageElement>('.body-text img')).filter(eligible);
    const previous = new Map<HTMLImageElement, { role: string | null; tab: string | null; label: string | null; alt: string | null }>();
    const prepare = (root: Element) => {
      const added = root instanceof HTMLImageElement ? [root] : root.querySelectorAll('img');
      for (const img of added) {
        if (previous.has(img) || !eligible(img) || img.matches('.native-slideshow__img')) continue;
        previous.set(img, { role: img.getAttribute('role'), tab: img.getAttribute('tabindex'), label: img.getAttribute('aria-label'), alt: img.getAttribute('alt') });
        img.setAttribute('role', 'button'); img.tabIndex = 0;
        img.setAttribute('aria-label', `Expand image${img.alt ? `: ${img.alt}` : ''}`);
        // A functional image needs action text: empty alt implies a presentational role.
        if (!img.alt) img.alt = 'Expand image';
      }
    };
    prepare(scope);
    const observer = new MutationObserver(records => {
      for (const record of records) {
        for (const node of record.addedNodes) {
          if (node instanceof Element && scope.contains(node)) prepare(node);
        }
      }
    });
    observer.observe(scope, { childList: true, subtree: true });
    const activate = (event: MouseEvent | KeyboardEvent) => {
      if (event instanceof KeyboardEvent && !['Enter', ' '].includes(event.key)) return;
      if (!(event.target instanceof Element)) return;
      const thumb = event.target.closest<HTMLButtonElement>('button[data-reader-image]');
      if (thumb && event instanceof KeyboardEvent) return; // Native button activation dispatches click.
      if (!thumb && !(event.target instanceof HTMLImageElement)) return;
      const candidates = images();
      const selected = thumb ? Number(thumb.dataset.readerImage) : candidates.indexOf(event.target as HTMLImageElement);
      if (!candidates[selected]) return;
      event.preventDefault();
      trigger.current = thumb || candidates[selected].closest<HTMLElement>('.native-slideshow__viewport') || candidates[selected];
      setItems(candidates.map(img => ({
        src: safeContentHref(img.getAttribute('data-full') || '', true) || img.currentSrc || img.src,
        thumbnail: img.currentSrc || img.src,
        alt: previous.get(img)?.alt ?? img.alt,
        caption: img.dataset.caption || img.closest('figure')?.querySelector('figcaption')?.textContent?.trim() || (previous.get(img)?.alt ?? img.alt),
      })));
      setStatus('loading');
      setIndex(selected); setOpen(true);
    };
    scope.addEventListener('click', activate); scope.addEventListener('keydown', activate);
    return () => {
      observer.disconnect(); scope.removeEventListener('click', activate); scope.removeEventListener('keydown', activate);
      for (const [img, attrs] of previous) for (const [key, value] of [['role', attrs.role], ['tabindex', attrs.tab], ['aria-label', attrs.label], ['alt', attrs.alt]]) {
        if (value === null) img.removeAttribute(key!); else img.setAttribute(key!, value!);
      }
    };
  }, [pathname]);

  useEffect(() => {
    if (!open || !dialog.current) return;
    const modal = dialog.current;
    reset();
    const previousOverflow = document.documentElement.style.overflow;
    modal.showModal(); document.documentElement.style.overflow = 'hidden';
    return () => {
      modal.close(); document.documentElement.style.overflow = previousOverflow;
      if (trigger.current?.isConnected) trigger.current.focus({ preventScroll: true });
    };
  }, [open, reset]);

  useEffect(() => { setOpen(false); }, [pathname]);
  const item = open ? items[index] : undefined;
  const multi = items.length > 1;
  const zoomed = view.scale > 1;
  const original = item && safeContentHref(item.src, true);
  const icon = { size: 22, color: 'currentColor', 'aria-hidden': true } as const;

  return (
    <dialog ref={dialog} className="lightbox-overlay" aria-label="Image viewer"
      onCancel={event => { event.preventDefault(); close(); }}
      onClick={event => { if (event.target === event.currentTarget) close(); }}
      onKeyDown={event => {
        if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey) return;
        if (event.key === 'Tab') {
          // WebKit can skip buttons entirely during native Tab traversal.
          const controls = Array.from(event.currentTarget.querySelectorAll<HTMLElement>('button:enabled:not([tabindex="-1"]),a[href],[tabindex="0"]'));
          const current = controls.indexOf(event.target as HTMLElement);
          const next = (current + (event.shiftKey ? -1 : 1) + controls.length) % controls.length;
          event.preventDefault();
          controls[next].focus({ preventScroll: true });
          return;
        }
        switch (event.key) {
          case 'ArrowLeft': if (zoomed) pan(80, 0); else move(-1); break;
          case 'ArrowRight': if (zoomed) pan(-80, 0); else move(1); break;
          case 'ArrowUp': case 'ArrowDown':
            if (!zoomed || (event.target as HTMLElement).classList.contains('lightbox-caption')) return;
            pan(0, event.key === 'ArrowUp' ? 80 : -80);
            break;
          case '+': case '=': zoom(1); break;
          case '-': zoom(-1); break;
          case '0': reset(); break;
          default: return;
        }
        event.preventDefault();
      }}>
      <button type="button" className="lightbox-close lightbox-pill lightbox-glass ui-rim" aria-label="Close image viewer" title="Close (Esc)" onClick={close} autoFocus>
        <Close data-icon-motion="close" {...icon} />
      </button>
      {multi && <div className="lightbox-navigation lightbox-pill lightbox-glass ui-rim" role="group" aria-label="Image navigation">
        <button type="button" aria-label="Previous image" title="Previous image" onClick={() => move(-1)}><ArrowLeft data-icon-motion="back" {...icon} /></button>
        <span aria-live="polite" aria-atomic="true">{index + 1} <span>/</span> {items.length}</span>
        <button type="button" aria-label="Next image" title="Next image" onClick={() => move(1)}><ArrowRight data-icon-motion="next" {...icon} /></button>
      </div>}
      {original && <a className="lightbox-open lightbox-pill lightbox-glass ui-rim" aria-label="Open full image in new tab" title="Open full image in new tab" href={original} target="_blank" rel="noopener noreferrer">
        <Open data-icon-motion="open" {...icon} />
      </a>}
      <div className="lightbox-stage" ref={stage} data-zoomed={zoomed} {...handlers}>
        {item && <>
          {status === 'loading' && <span className="lightbox-loading" role="status">Loading image…</span>}
          {status === 'failed' && <span role="status">Couldn’t load the image.</span>}
          {/* Keep the full file separate from the optimised inline preview. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img key={index} ref={image} className="lightbox-img" src={item.src} alt={item.alt}
            draggable={false} data-ready={status === 'ready'}
            style={{ transform: zoomed ? `translate(${view.x}px, ${view.y}px) scale(${view.scale})` : undefined }}
            onLoad={() => setStatus('ready')}
            onError={event => {
              const img = event.currentTarget;
              if (item.thumbnail && img.src !== item.thumbnail) img.src = item.thumbnail;
              else setStatus('failed');
            }}/>
        </>}
      </div>
      {item?.caption && <div key={index} className={zoomed ? "lightbox-caption lightbox-glass" : "lightbox-caption"} tabIndex={0} aria-live="polite">{item.caption}</div>}
      {item && multi && <Filmstrip railOnly label="Article images" items={items} value={index}
        onChange={next => move(next - index)} />}
      <div className="lightbox-zoom lightbox-pill lightbox-glass ui-rim" role="group" aria-label="Image zoom">
        <button type="button" aria-label="Zoom out" title="Zoom out (−)" aria-disabled={!zoomed} onClick={() => zoom(-1)}><Minus data-icon-motion="minus" {...icon} /></button>
        <button type="button" aria-label="Reset zoom" title="Fit to screen (0)" onClick={reset}>{Math.round(view.scale * 100)}%</button>
        <button type="button" aria-label="Zoom in" title="Zoom in (+)" aria-disabled={!canZoomIn} onClick={() => zoom(1)}><Add data-icon-motion="add" {...icon} /></button>
      </div>
    </dialog>
  );
}
