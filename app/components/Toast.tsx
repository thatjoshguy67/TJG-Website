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
  const closing = closingMessage === message;
  const surface = useRef<HTMLDivElement>(null);

  useKeyboardInset(surface);
  useEffect(() => {
    if (paused) return;
    const exit = setTimeout(() => setClosingMessage(message), duration);
    return () => clearTimeout(exit);
  }, [duration, message, paused]);
  useExitCompletion(surface, closing, onClose);

  // Toasts only appear after an interaction, so they never render on the server.
  if (action) return createPortal(<div ref={surface} className={sesl ? 'ui-toast ui-snackbar ui-surface-floating' : 'ui-toast ui-snackbar'}
    data-closing={closing || undefined} onPointerEnter={event => { if (event.pointerType !== 'touch') setPaused(true); }}
    onPointerLeave={event => setPaused(event.currentTarget.contains(document.activeElement))}
    onFocus={() => setPaused(true)} onBlur={() => setPaused(false)}>
    <span role="status">{message}</span>
    <Button emphasis="low" disabled={closing}
      onClick={() => { setClosingMessage(message); action.run(); }}>{action.label}</Button>
  </div>, document.body);
  if (!sesl) return <div ref={surface} className={`toast ${closing ? '' : 'show'}`} role="status">{message}</div>;
  return createPortal(<div ref={surface} className="ui-toast" role="status" data-closing={closing || undefined}>{message}</div>, document.body);
}
