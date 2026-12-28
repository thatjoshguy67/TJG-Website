'use client';

import { type ReactNode, useEffect, useId, useRef, useState } from 'react';
import { useExitCompletion } from './useExitCompletion';
import { createPortal } from 'react-dom';
import SheetHandle from './SheetHandle';
import { useSesl } from '../ThemeProvider';

/** SESL alert dialog: title, body and an equal-width flat button bar. */
export default function ConfirmDialog({ title, text, children, cancelLabel = 'Cancel', confirmLabel = 'Apply', neutral, confirmDisabled = false, destructive = false, sheet = false, onCancel, onConfirm }: {
  neutral?: { label: string; onClick: () => void };
  title: string; text?: string; children?: ReactNode; cancelLabel?: string; confirmLabel?: string; confirmDisabled?: boolean; destructive?: boolean; sheet?: boolean; onCancel: () => void; onConfirm: () => void;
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
    if (!dialog) return;
    dialog.showModal();
    // Measure the labels in the equal-width layout, including font changes.
    const actions = dialog.querySelector<HTMLElement>('.ui-dialog-actions')!;
    function arrange() {
      actions.removeAttribute('data-stacked');
      const overflow = Array.from(actions.children).some(button => button.scrollWidth > button.clientWidth);
      actions.toggleAttribute('data-stacked', overflow);
    }
    const observer = new ResizeObserver(arrange);
    observer.observe(dialog);
    document.fonts.addEventListener('loadingdone', arrange);
    const viewport = window.visualViewport;
    function fit() {
      if (!viewport || !dialog) return;
      const zoomed = viewport.scale > 1.01;
      dialog.style.setProperty('--dialog-viewport-height', zoomed ? '100dvh' : viewport.height + 'px');
      dialog.style.setProperty('--dialog-viewport-top', (zoomed ? 0 : viewport.offsetTop) + 'px');
      dialog.style.setProperty('--dialog-viewport-bottom', (zoomed ? 0 : Math.max(0, innerHeight - viewport.height - viewport.offsetTop)) + 'px');
    }
    function alignScrim() {
      dialog?.style.setProperty('--scrim-scroll', window.scrollY + 'px');
    }
    alignScrim();
    window.addEventListener('scroll', alignScrim, { passive: true });
    fit();
    viewport?.addEventListener('resize', fit);
    viewport?.addEventListener('scroll', fit);
    return () => {
      window.removeEventListener('scroll', alignScrim);
      viewport?.removeEventListener('resize', fit);
      viewport?.removeEventListener('scroll', fit);
      document.fonts.removeEventListener('loadingdone', arrange);
      observer.disconnect();
      dialog.close();
      if (previousFocus?.isConnected) previousFocus.focus({ preventScroll: true });
    };
  }, []);
  useExitCompletion(ref, result !== null, () => {
    if (result === 'confirm') onConfirm();
    else onCancel();
  });

  useEffect(() => {
    if (sesl) return;
    const onKeyDown = (event: KeyboardEvent) => { if (event.key === 'Escape') callbacks.current.onCancel(); };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [sesl]);

  const finish = (value: 'cancel' | 'confirm') => setResult(current => current ?? value);
  if (!sesl) return createPortal(<div className="dialogue-overlay show" onClick={onCancel}>
    <div className="dialogue-sheet" role="dialog" aria-modal="true" aria-labelledby={`${id}-title`} aria-describedby={text ? `${id}-text` : undefined} onClick={event => event.stopPropagation()}>
      <div className="dialogue-content">
        <div className="dialogue-title" id={`${id}-title`}>{title}</div>
        <div className="dialogue-body" id={`${id}-text`}>{text ?? children}</div>
      </div>
      <div className="dialogue-buttons">
        <button type="button" className="dialogue-btn cancel-btn" onClick={onCancel} autoFocus>{cancelLabel}</button>
        <div className="dialogue-btn-separator" />
        <button type="button" className="dialogue-btn confirm-btn" disabled={confirmDisabled} onClick={onConfirm}>{confirmLabel}</button>
      </div>
    </div>
  </div>, document.body);
  return createPortal(<dialog ref={ref} className="ui-dialog ui-surface-floating" data-sheet={sheet || undefined} data-smooth-corners data-closing={result ? true : undefined}
    aria-labelledby={`${id}-title`} aria-describedby={text ? `${id}-text` : undefined}
    onCancel={event => { event.preventDefault(); finish('cancel'); }} onClick={event => {
      if (event.target !== event.currentTarget) return;
      const rect = event.currentTarget.getBoundingClientRect();
      if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) finish('cancel');
    }}>
    {sheet && <SheetHandle dismiss={() => finish('cancel')} />}
    <h2 className="ui-dialog-title" id={`${id}-title`}>{title}</h2>
    <div className="ui-dialog-body" id={`${id}-text`}>{text ?? children}</div>
    <div className="ui-dialog-actions" data-three={neutral ? true : undefined}>
      {neutral && <button type="button" className="ui-dialog-button ui-recoil" onClick={neutral.onClick}>{neutral.label}</button>}
      <button type="button" className="ui-dialog-button ui-recoil" onClick={() => finish('cancel')} autoFocus>{cancelLabel}</button>
      <button type="button" className="ui-dialog-button ui-recoil" disabled={confirmDisabled} data-destructive={destructive || undefined} onClick={() => finish('confirm')}>{confirmLabel}</button>
    </div>
  </dialog>, document.body);
}
