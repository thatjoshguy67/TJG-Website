"use client";
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useSesl } from './ThemeProvider';

interface ToastProps {
  message: string;
  duration?: number;
  onClose: () => void;
}

/** Matches --sesl-duration-short, the toast fade-out, and the legacy fade. */
const EXIT_DURATION = 150;
const LEGACY_EXIT_DURATION = 300;

/** SESL custom toast: grows and fades in from its bottom edge. */
export default function Toast({ message, duration = 3000, onClose }: ToastProps) {
  const sesl = useSesl();
  const [closing, setClosing] = useState(false);
  const close = useRef(onClose);
  useEffect(() => { close.current = onClose; });

  useEffect(() => {
    const exit = setTimeout(() => setClosing(true), duration);
    return () => clearTimeout(exit);
  }, [duration, message]);
  useEffect(() => {
    if (!closing) return;
    const done = setTimeout(() => close.current(), sesl ? EXIT_DURATION : LEGACY_EXIT_DURATION);
    return () => clearTimeout(done);
  }, [closing, sesl]);

  // Toasts only appear after an interaction, so they never render on the server.
  if (!sesl) return <div className={`toast ${closing ? '' : 'show'}`} role="status">{message}</div>;
  return createPortal(<div className="ui-toast" role="status" data-closing={closing || undefined}>{message}</div>, document.body);
}
