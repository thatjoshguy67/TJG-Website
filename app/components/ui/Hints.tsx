'use client';

import { useEffect, useRef, useState, type RefObject } from 'react';
import { createPortal } from 'react-dom';
import { localPreferences } from '../../../lib/browserStorage';
import { useAnchoredPosition } from './useAnchoredPosition';

function HintSurface({ target, text, side = false, tip = false }: {
  target: HTMLElement; text: string; side?: boolean; tip?: boolean;
}) {
  const anchor = useRef(target);
  const panel = useRef<HTMLDivElement>(null);
  const position = useAnchoredPosition(true, anchor, panel, side ? 'right' : 'bottom-start');
  return createPortal(<div role={tip ? 'status' : 'tooltip'} className="ui-hint" ref={panel}
    data-tip={tip || undefined}
    style={{ top: position?.top, left: position?.left, visibility: position ? 'visible' : 'hidden' }}>
    {text}
  </div>, target.closest('dialog') ?? document.body);
}

/** Icon controls already have an accessible name. Show that same name on hover or focus. */
export function HoverHints() {
  const [hint, setHint] = useState<{ target: HTMLElement; text: string; side: boolean } | null>(null);
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    let active: HTMLElement | null = null;
    function hide() {
      if (!active) return;
      clearTimeout(timer);
      active = null;
      setHint(null);
    }
    function show(event: PointerEvent | FocusEvent) {
      if ('pointerType' in event && (event.pointerType === 'touch' || event.buttons)) return;
      if (!(event.target instanceof Element)) return;
      const target = event.target.closest<HTMLElement>('[data-hint], .desktop-nav.collapsed a');
      if (!target || target === active || (event.type === 'focusin' && !target.matches(':focus-visible'))) return;
      const text = target.getAttribute('aria-label') || target.textContent?.trim();
      if (!text) return;
      hide();
      active = target;
      timer = setTimeout(() => {
        if (target.isConnected && target.getClientRects().length) {
          setHint({ target, text, side: !!target.closest('.desktop-nav') });
        }
      }, event.type === 'focusin' ? 150 : 500);
    }
    function leave(event: FocusEvent | PointerEvent) {
      if (active && !(event.relatedTarget instanceof Node && active.contains(event.relatedTarget))) hide();
    }
    function key(event: KeyboardEvent) { if (event.key === 'Escape') hide(); }
    document.addEventListener('pointerover', show);
    document.addEventListener('pointerout', leave);
    document.addEventListener('focusin', show);
    document.addEventListener('focusout', leave);
    document.addEventListener('pointerdown', hide, true);
    document.addEventListener('keydown', key);
    document.addEventListener('scroll', hide, true);
    return () => {
      clearTimeout(timer);
      document.removeEventListener('pointerover', show);
      document.removeEventListener('pointerout', leave);
      document.removeEventListener('focusin', show);
      document.removeEventListener('focusout', leave);
      document.removeEventListener('pointerdown', hide, true);
      document.removeEventListener('keydown', key);
      document.removeEventListener('scroll', hide, true);
    };
  }, []);
  return hint && <HintSurface {...hint} />;
}

/** Teach resizing once, after an intentional expansion and only if the handle is visible. */
export function DrawerTip({ handle }: { handle: RefObject<HTMLElement | null> }) {
  const [target, setTarget] = useState<HTMLElement | null>(null);
  useEffect(() => {
    const key = 'drawerResizeTipSeen';
    if (localPreferences.getItem(key)) return;
    let timeout: ReturnType<typeof setTimeout>;
    const timer = setTimeout(() => {
      const anchor = handle.current;
      if (!anchor?.getClientRects().length || document.hidden) return;
      localPreferences.setItem(key, 'true');
      setTarget(anchor);
      timeout = setTimeout(dismiss, 5500);
    }, 550);
    function dismiss() {
      clearTimeout(timer);
      clearTimeout(timeout);
      setTarget(null);
    }
    document.addEventListener('pointerdown', dismiss, true);
    document.addEventListener('keydown', dismiss);
    return () => {
      clearTimeout(timer);
      clearTimeout(timeout);
      document.removeEventListener('pointerdown', dismiss, true);
      document.removeEventListener('keydown', dismiss);
    };
  }, [handle]);
  return target && <HintSurface target={target} text="Drag this edge to resize navigation. Double-click to reset." side tip />;
}
