'use client';

import { useCallback, useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { useAnchoredPosition } from './ui/useAnchoredPosition';
import useKeyboardHints from './useKeyboardHints';
import { createPortal } from 'react-dom';
import { useSesl } from './ThemeProvider';

const SURFACE_INSET = 8;
const CORNER_RADIUS = 20;
/** sesl_hover_popup_corner_radius */
const SESL_CORNER_RADIUS = 22;
const TIP_SIZE = 7;

function surfacePath(width: number, height: number, arrow: number, placement: 'top' | 'right', cornerRadius: number) {
  const x = SURFACE_INSET;
  const right = x + width;
  const bottom = x + height;
  const radius = Math.min(cornerRadius, width / 2, height / 2);
  const tip = x + arrow;
  return [
    `M ${x + radius} ${x} H ${right - radius} A ${radius} ${radius} 0 0 1 ${right} ${x + radius}`,
    `V ${bottom - radius} A ${radius} ${radius} 0 0 1 ${right - radius} ${bottom}`,
    placement === 'top' ? `H ${tip + TIP_SIZE} L ${tip} ${bottom + TIP_SIZE} L ${tip - TIP_SIZE} ${bottom}` : '',
    `H ${x + radius} A ${radius} ${radius} 0 0 1 ${x} ${bottom - radius}`,
    placement === 'right' ? `V ${tip + TIP_SIZE} L ${x - TIP_SIZE} ${tip} L ${x} ${tip - TIP_SIZE}` : '',
    `V ${x + radius} A ${radius} ${radius} 0 0 1 ${x + radius} ${x} Z`,
  ].join(' ');
}

export default function ShortcutPopover({ title, content, placement = 'top', keyboardOnly = true, children }: {
  title: ReactNode;
  content: ReactNode;
  placement?: 'top' | 'right';
  keyboardOnly?: boolean;
  children: (descriptionId: string | undefined) => ReactNode;
}) {
  const sesl = useSesl();
  const showHints = useKeyboardHints();
  const enabled = !keyboardOnly || showHints;
  const id = useId();
  const anchor = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const exitTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [open, setOpen] = useState(false);
  const [closing, setClosing] = useState(false);
  const position = useAnchoredPosition(open && enabled, anchor, panel, placement);
  const cancelClose = () => { if (timer.current) clearTimeout(timer.current); };
  const dismiss = useCallback(() => {
    if (timer.current) clearTimeout(timer.current);
    if (exitTimer.current) clearTimeout(exitTimer.current);
    setClosing(true);
    exitTimer.current = setTimeout(() => setOpen(false), 140);
  }, []);
  const show = () => {
    cancelClose();
    if (exitTimer.current) clearTimeout(exitTimer.current);
    if (enabled) { setClosing(false); setOpen(true); }
  };
  const close = () => { cancelClose(); timer.current = setTimeout(dismiss, 120); };

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
    if (exitTimer.current) clearTimeout(exitTimer.current);
  }, []);
  useEffect(() => {
    if (!open || !enabled) return;
    const onKeyDown = (event: KeyboardEvent) => { if (event.key === 'Escape') dismiss(); };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, enabled, dismiss]);

  const outline = position ? surfacePath(position.width, position.height, position.arrow, placement, sesl ? SESL_CORNER_RADIUS : CORNER_RADIUS) : '';

  return <div ref={anchor} className="shortcut-popover-anchor"
    onMouseEnter={show} onMouseLeave={close} onFocus={show} onBlur={close}
    onClickCapture={dismiss}>
    {children(open && enabled && !closing ? id : undefined)}
    {open && enabled && createPortal(<div ref={panel} id={id} role="tooltip"
      aria-hidden={closing || undefined}
      className={`shortcut-popover shortcut-popover--${placement}${closing ? ' shortcut-popover--closing' : ''}`}
      style={{ left: position?.left ?? 0, top: position?.top ?? 0, visibility: position ? 'visible' : 'hidden' }}
      onMouseEnter={show} onMouseLeave={close}>
      {position && <div className="shortcut-popover-surface" aria-hidden="true">
        <div className="shortcut-popover-fill" style={{ clipPath: `path('${outline}')` }} />
        <svg width="100%" height="100%" className="shortcut-popover-outline">
          <path d={outline} />
        </svg>
      </div>}
      <strong className="shortcut-popover-title">{title}</strong>
      <div className="shortcut-popover-content">{content}</div>
    </div>, document.body)}
  </div>;
}
