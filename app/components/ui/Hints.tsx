'use client';

import { useEffect, useRef, useState, type RefObject } from 'react';
import { createPortal } from 'react-dom';
import { localPreferences } from '../../../lib/browserStorage';
import { useExitCompletion } from './useExitCompletion';
import { useAnchoredPosition } from './useAnchoredPosition';

function HintSurface({ target, text, side = false, tip = false, closing = false, onExit }: {
  target: HTMLElement; text: string; side?: boolean; tip?: boolean; closing?: boolean; onExit?: () => void;
}) {
  const anchor = useRef(target);
  const panel = useRef<HTMLDivElement>(null);
  useExitCompletion(panel, closing, () => onExit?.());
  const position = useAnchoredPosition(!closing, anchor, panel, side ? 'right' : 'bottom-start');
  return createPortal(<div role={tip ? 'status' : 'tooltip'} className="ui-hint" ref={panel}
    data-tip={tip || undefined} data-closing={closing || undefined}
    style={{ top: position?.top, left: position?.left, visibility: position ? 'visible' : 'hidden' }}>
    {text}
  </div>, target.closest('dialog') ?? document.body);
}

/** Icon controls already have an accessible name. Show that same name on hover or focus. */
export function HoverHints() {
  const [closing, setClosing] = useState(false);
  const [hint, setHint] = useState<{ target: HTMLElement; text: string; side: boolean } | null>(null);
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    let active: HTMLElement | null = null;
    let touch: { id: number; x: number; y: number } | undefined;
    let held: HTMLElement | null = null;
    function hide() {
      if (touch) document.removeEventListener('pointermove', move, true);
      touch = undefined;
      if (!active) return;
      clearTimeout(timer);
      active = null;
      setClosing(true);
    }
    function show(event: PointerEvent | FocusEvent) {
      if (event.type !== 'pointerdown' && 'pointerType' in event && (event.pointerType === 'touch' || event.buttons)) return;
      if (!(event.target instanceof Element)) return;
      const target = event.target.closest<HTMLElement>('[data-hint], .desktop-nav.collapsed a');
      if (!target || target === active || (event.type === 'focusin' && !target.matches(':focus-visible'))) return;
      const text = target.getAttribute('aria-label') || target.textContent?.trim();
      if (!text) return;
      hide();
      active = target;
      if ('pointerType' in event && event.type === 'pointerdown') {
        document.addEventListener('pointermove', move, true);
        touch = { id: event.pointerId, x: event.clientX, y: event.clientY };
      }
      timer = setTimeout(() => {
        if (target.isConnected && target.getClientRects().length) {
          if (touch) held = target;
          setClosing(false);
          setHint({ target, text, side: !!target.closest('.desktop-nav') });
        }
      }, event.type === 'focusin' ? 150 : 500);
    }
    function leave(event: FocusEvent | PointerEvent) {
      if (active && !(event.relatedTarget instanceof Node && active.contains(event.relatedTarget))) hide();
    }
    function press(event: PointerEvent) {
      held = null;
      hide();
      if (event.isPrimary && event.pointerType === 'touch') show(event);
    }
    function move(event: PointerEvent) {
      if (touch?.id === event.pointerId && Math.hypot(event.clientX - touch.x, event.clientY - touch.y) > 10) hide();
    }
    function release(event: PointerEvent) {
      if (event.pointerId === touch?.id) hide();
    }
    function suppress(event: MouseEvent) {
      if (!held || !(event.target instanceof Node) || !held.contains(event.target)) return;
      if (event.type === 'click' && !event.detail) return;
      event.preventDefault();
      event.stopPropagation();
      if (event.type === 'click') held = null;
    }
    function key(event: KeyboardEvent) { if (event.key === 'Escape') hide(); }
    document.addEventListener('pointerover', show);
    document.addEventListener('pointerout', leave);
    document.addEventListener('focusin', show);
    document.addEventListener('focusout', leave);
    document.addEventListener('pointerdown', press, true);
    document.addEventListener('pointerup', release, true);
    document.addEventListener('pointercancel', release, true);
    document.addEventListener('click', suppress, true);
    document.addEventListener('contextmenu', suppress, true);
    document.addEventListener('keydown', key);
    document.addEventListener('scroll', hide, true);
    return () => {
      clearTimeout(timer);
      document.removeEventListener('pointerover', show);
      document.removeEventListener('pointerout', leave);
      document.removeEventListener('focusin', show);
      document.removeEventListener('focusout', leave);
      document.removeEventListener('pointerdown', press, true);
      document.removeEventListener('pointermove', move, true);
      document.removeEventListener('pointerup', release, true);
      document.removeEventListener('pointercancel', release, true);
      document.removeEventListener('click', suppress, true);
      document.removeEventListener('contextmenu', suppress, true);
      document.removeEventListener('keydown', key);
      document.removeEventListener('scroll', hide, true);
    };
  }, []);
  return hint && <HintSurface {...hint} closing={closing} onExit={() => setHint(null)} />;
}

/** Teach resizing once, after an intentional expansion and only if the handle is visible. */
export function DrawerTip({ handle }: { handle: RefObject<HTMLElement | null> }) {
  const [closing, setClosing] = useState(false);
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
      setClosing(true);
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
  return target && <HintSurface closing={closing} onExit={() => setTarget(null)} target={target} text="Drag this edge to resize navigation. Double-click to reset." side tip />;
}
