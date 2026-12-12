"use client";
import { useEffect, useRef, useState } from 'react';
import { useExitCompletion } from './ui/useExitCompletion';
import { createPortal } from 'react-dom';
import { useSesl } from './ThemeProvider';

interface ToastProps {
  message: string;
  duration?: number;
  onClose: () => void;
}

/** SESL custom toast: grows and fades in from its bottom edge. */
export default function Toast({ message, duration = 3000, onClose }: ToastProps) {
  const sesl = useSesl();
  const [closingMessage, setClosingMessage] = useState<string | null>(null);
  const closing = closingMessage === message;
  const surface = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const exit = setTimeout(() => setClosingMessage(message), duration);
    return () => clearTimeout(exit);
  }, [duration, message]);
  useExitCompletion(surface, closing, onClose);

  // Toasts only appear after an interaction, so they never render on the server.
  if (!sesl) return <div ref={surface} className={`toast ${closing ? '' : 'show'}`} role="status">{message}</div>;
  return createPortal(<div ref={surface} className="ui-toast" role="status" data-closing={closing || undefined}>{message}</div>, document.body);
}
