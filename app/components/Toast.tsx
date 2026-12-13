"use client";
import { useEffect, useRef, useState } from 'react';
import { useExitCompletion } from './ui/useExitCompletion';
import { createPortal } from 'react-dom';
import { useSesl } from './ThemeProvider';

interface ToastProps {
  message: string;
  duration?: number;
  action?: { label: string; run: () => void };
  onClose: () => void;
}

/** SESL custom toast: grows and fades in from its bottom edge. */
export default function Toast({ message, action, duration = action ? 6000 : 3000, onClose }: ToastProps) {
  const sesl = useSesl();
  const [closingMessage, setClosingMessage] = useState<string | null>(null);
  const [paused, setPaused] = useState(false);
  const closing = closingMessage === message;
  const surface = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (paused) return;
    const exit = setTimeout(() => setClosingMessage(message), duration);
    return () => clearTimeout(exit);
  }, [duration, message, paused]);
  useExitCompletion(surface, closing, onClose);

  // Toasts only appear after an interaction, so they never render on the server.
  if (action) return createPortal(<div ref={surface} className="ui-toast ui-snackbar"
    data-closing={closing || undefined} onPointerEnter={() => setPaused(true)}
    onPointerLeave={event => setPaused(event.currentTarget.contains(document.activeElement))}
    onFocus={() => setPaused(true)} onBlur={() => setPaused(false)}>
    <span role="status">{message}</span>
    <button type="button" className="ui-recoil" disabled={closing}
      onClick={() => { setClosingMessage(message); action.run(); }}>{action.label}</button>
  </div>, document.body);
  if (!sesl) return <div ref={surface} className={`toast ${closing ? '' : 'show'}`} role="status">{message}</div>;
  return createPortal(<div ref={surface} className="ui-toast" role="status" data-closing={closing || undefined}>{message}</div>, document.body);
}
