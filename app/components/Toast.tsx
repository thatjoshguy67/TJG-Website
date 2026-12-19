"use client";
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useExitCompletion } from './ui/useExitCompletion';
import { createPortal } from 'react-dom';
import { useKeyboardInset } from './ui/useKeyboardInset';
import { Button } from './ui/Button';
import { useSesl } from './ThemeProvider';

interface ToastProps {
  message: string;
  duration?: number;
  action?: { label: string; run: () => void };
  onClose: () => void;
}

// Each caller owns its message and Undo closure. Start the timeout only at the front.
const pending = new Set<() => void>();
export default function Toast(props: ToastProps) {
  const [ready, setReady] = useState(false);
  useLayoutEffect(() => {
    const show = () => setReady(true);
    pending.add(show);
    if (pending.size === 1) show();
    return () => {
      pending.delete(show);
      pending.values().next().value?.();
    };
  }, []);
  return ready ? <ToastSurface {...props} /> : null;
}

function ToastSurface({ message, action, duration = action ? 6000 : 3000, onClose }: ToastProps) {
  const sesl = useSesl();
  const [closingMessage, setClosingMessage] = useState<string | null>(null);
  const [paused, setPaused] = useState(false);
  const swipe = useRef<{ id: number; x: number; dx: number } | null>(null);
  const closing = closingMessage === message;
  const surface = useRef<HTMLDivElement>(null);

  useKeyboardInset(surface);
  useEffect(() => {
    if (paused) return;
    const exit = setTimeout(() => setClosingMessage(message), duration);
    return () => clearTimeout(exit);
  }, [duration, message, paused]);
  useExitCompletion(surface, closing, onClose);

  function release(event: React.PointerEvent<HTMLDivElement>, cancelled: boolean) {
    const drag = swipe.current;
    if (!drag || drag.id !== event.pointerId) return;
    swipe.current = null;
    const bar = event.currentTarget;
    const dismiss = !cancelled && Math.abs(drag.dx) > bar.offsetWidth * .32;
    bar.style.removeProperty('translate');
    if (Math.abs(drag.dx) > 6 && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      bar.animate([{ translate: 'calc(-50% + ' + drag.dx + 'px) 0' }, { translate: dismiss ? Math.sign(drag.dx) * innerWidth + 'px 0' : '-50% 0' }],
        { duration: dismiss ? 150 : 240, easing: 'ease-out', fill: dismiss ? 'forwards' : 'none' });
    }
    if (dismiss) setClosingMessage(message);
    else setPaused(bar.matches(':focus-within') || (event.pointerType === 'mouse' && bar.matches(':hover')));
  }

  // Toasts only appear after an interaction, so they never render on the server.
  if (action) return createPortal(<div ref={surface} className={sesl ? 'ui-toast ui-snackbar ui-surface-floating' : 'ui-toast ui-snackbar'}
    data-closing={closing || undefined}
    onPointerDown={event => {
      if (!sesl || closing || !event.isPrimary || event.button !== 0) return;
      setPaused(true);
      swipe.current = { id: event.pointerId, x: event.clientX, dx: 0 };
      // Capture on the original target so short taps still activate Undo.
      (event.target as Element).setPointerCapture(event.pointerId);
    }}
    onPointerMove={event => {
      const drag = swipe.current;
      if (!drag || drag.id !== event.pointerId) return;
      drag.dx = event.clientX - drag.x;
      if (Math.abs(drag.dx) > 6) {
        event.currentTarget.setPointerCapture(event.pointerId);
        event.currentTarget.style.translate = 'calc(-50% + ' + drag.dx + 'px) 0';
      }
    }}
    onLostPointerCapture={event => {
      if (event.target === event.currentTarget) release(event, true);
    }}
    onPointerCancel={event => release(event, true)}
    onPointerUp={event => release(event, false)}
    onPointerEnter={event => { if (event.pointerType !== 'touch') setPaused(true); }}
    onPointerLeave={event => { if (!swipe.current) setPaused(event.currentTarget.matches(':focus-within')); }}
    onFocus={() => setPaused(true)} onBlur={() => setPaused(false)}>
    <span role="status">{message}</span>
    <Button emphasis="low" disabled={closing}
      onClick={() => { setClosingMessage(message); action.run(); }}>{action.label}</Button>
  </div>, document.body);
  if (!sesl) return <div ref={surface} className={`toast ${closing ? '' : 'show'}`} role="status">{message}</div>;
  return createPortal(<div ref={surface} className="ui-toast" role="status" data-closing={closing || undefined}>{message}</div>, document.body);
}
