'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useSesl } from '../ThemeProvider';

/** Matches --sesl-duration-dialog-move. */
const EXIT_DURATION = 300;

/** SESL alert dialog: title, body and an equal-width flat button bar. */
export default function ConfirmDialog({ title, text, cancelLabel = 'Cancel', confirmLabel = 'Apply', destructive = false, onCancel, onConfirm }: {
  title: string; text: string; cancelLabel?: string; confirmLabel?: string; destructive?: boolean; onCancel: () => void; onConfirm: () => void;
}) {
  const sesl = useSesl();
  const ref = useRef<HTMLDialogElement>(null);
  const id = useId();
  const [result, setResult] = useState<'cancel' | 'confirm' | null>(null);
  const callbacks = useRef({ onCancel, onConfirm });
  useEffect(() => { callbacks.current = { onCancel, onConfirm }; });

  useEffect(() => {
    const previousFocus = document.activeElement as HTMLElement | null;
    const dialog = ref.current;
    dialog?.showModal();
    return () => { dialog?.close(); if (previousFocus?.isConnected) previousFocus.focus({ preventScroll: true }); };
  }, []);
  useEffect(() => {
    if (!result) return;
    const timer = setTimeout(() => (result === 'confirm' ? callbacks.current.onConfirm : callbacks.current.onCancel)(), EXIT_DURATION);
    return () => clearTimeout(timer);
  }, [result]);

  useEffect(() => {
    if (sesl) return;
    const onKeyDown = (event: KeyboardEvent) => { if (event.key === 'Escape') callbacks.current.onCancel(); };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [sesl]);

  const finish = (value: 'cancel' | 'confirm') => setResult(current => current ?? value);
  if (!sesl) return createPortal(<div className="dialogue-overlay show" onClick={onCancel}>
    <div className="dialogue-sheet" role="dialog" aria-modal="true" aria-labelledby={`${id}-title`} aria-describedby={`${id}-text`} onClick={event => event.stopPropagation()}>
      <div className="dialogue-content">
        <div className="dialogue-title" id={`${id}-title`}>{title}</div>
        <div className="dialogue-body" id={`${id}-text`}>{text}</div>
      </div>
      <div className="dialogue-buttons">
        <button type="button" className="dialogue-btn cancel-btn" onClick={onCancel} autoFocus>{cancelLabel}</button>
        <div className="dialogue-btn-separator" />
        <button type="button" className="dialogue-btn confirm-btn" onClick={onConfirm}>{confirmLabel}</button>
      </div>
    </div>
  </div>, document.body);
  return createPortal(<dialog ref={ref} className="ui-dialog ui-surface-floating" data-smooth-corners data-closing={result ? true : undefined}
    aria-labelledby={`${id}-title`} aria-describedby={`${id}-text`}
    onCancel={event => { event.preventDefault(); finish('cancel'); }} onClick={event => {
      if (event.target !== event.currentTarget) return;
      const rect = event.currentTarget.getBoundingClientRect();
      if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) finish('cancel');
    }}>
    <h2 className="ui-dialog-title" id={`${id}-title`}>{title}</h2>
    <p className="ui-dialog-body" id={`${id}-text`}>{text}</p>
    <div className="ui-dialog-actions">
      <button type="button" className="ui-dialog-button ui-recoil" onClick={() => finish('cancel')} autoFocus>{cancelLabel}</button>
      <button type="button" className="ui-dialog-button ui-recoil" data-destructive={destructive || undefined} onClick={() => finish('confirm')}>{confirmLabel}</button>
    </div>
  </dialog>, document.body);
}
