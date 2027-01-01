'use client';

import { useRef, type CSSProperties, type PointerEvent } from 'react';
import { Switch as KitSwitch } from '@thatjoshguy/oneui';
import { useSesl } from './ThemeProvider';

const TRAVEL = 14; // Legacy slider
const FLICK_SPEED = .3; // CSS px/ms

interface SwitchProps {
  id: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
  style?: CSSProperties;
  className?: string;
  ariaLabel?: string;
  ariaLabelledBy?: string;
  ariaDescribedBy?: string;
  asLabel?: boolean;
}

export default function Switch(props: SwitchProps) {
  if (!useSesl()) return <LegacySwitch {...props} />;
  const { id, checked, onChange, disabled, style, className = '', ariaLabel, ariaLabelledBy, ariaDescribedBy, asLabel } = props;
  const control = <KitSwitch id={id} checked={checked} onChange={onChange} disabled={disabled}
    label={ariaLabel ?? ''} aria-labelledby={ariaLabelledBy} aria-describedby={ariaDescribedBy}
    className={`ui-switch ${className}`} />;
  if (asLabel) return <label htmlFor={id} className="ui-switch-host" style={style}>{control}</label>;
  return style ? <span className="ui-switch-host" style={style}>{control}</span> : control;
}

function LegacySwitch({ id, checked, onChange, disabled, style, className = '', ariaLabel, ariaLabelledBy, ariaDescribedBy, asLabel }: SwitchProps) {
  const container = useRef<HTMLDivElement & HTMLLabelElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const gesture = useRef<{ x: number; y: number; start: number; lastX: number; lastAt: number; speed: number; dragging: boolean; rtl: boolean } | null>(null);
  const suppressClick = useRef(false);
  const reset = () => {
    gesture.current = null;
    container.current?.classList.remove('is-active', 'is-dragging');
    container.current?.style.removeProperty('--knob-x');
  };
  const cancel = () => { if (gesture.current) { suppressClick.current = true; reset(); } };
  const down = (event: PointerEvent) => {
    if (disabled || !event.isPrimary || event.button !== 0) return;
    suppressClick.current = false;
    input.current?.focus({ preventScroll: true });
    const rtl = getComputedStyle(event.currentTarget).direction === 'rtl';
    gesture.current = { x: event.clientX, y: event.clientY, start: checked ? TRAVEL : 0, lastX: event.clientX, lastAt: event.timeStamp, speed: 0, dragging: false, rtl };
    container.current?.classList.add('is-active');
    container.current?.setPointerCapture(event.pointerId);
  };
  const move = (event: PointerEvent) => {
    const current = gesture.current;
    if (!current) return;
    const dx = event.clientX - current.x;
    if (!current.dragging && Math.abs(event.clientY - current.y) > Math.max(4, Math.abs(dx))) { cancel(); return; }
    if (Math.abs(dx) > 4) current.dragging = true;
    if (!current.dragging) return;
    const elapsed = event.timeStamp - current.lastAt;
    if (elapsed > 0) {
      current.speed = (event.clientX - current.lastX) / elapsed;
      current.lastX = event.clientX;
      current.lastAt = event.timeStamp;
    }
    const position = Math.max(0, Math.min(TRAVEL, current.start + dx * (current.rtl ? -1 : 1)));
    container.current?.classList.add('is-dragging');
    container.current?.style.setProperty('--knob-x', `${position * (current.rtl ? -1 : 1)}px`);
  };
  const up = (event: PointerEvent) => {
    const current = gesture.current;
    if (!current) return;
    if (current.dragging && !disabled) {
      const dx = (event.clientX - current.x) * (current.rtl ? -1 : 1);
      const position = Math.max(0, Math.min(TRAVEL, current.start + dx));
      const velocity = (current.rtl ? -1 : 1) * current.speed;
      const next = event.timeStamp - current.lastAt < 80 && Math.abs(velocity) > FLICK_SPEED
        ? velocity > 0 : position >= TRAVEL / 2;
      suppressClick.current = true;
      if (next !== checked) onChange(next);
    }
    reset();
  };
  const Tag = asLabel ? 'label' : 'div';
  return <Tag ref={container} {...(asLabel ? { htmlFor: id } : {})} className={`switch ${className}`} style={style}
    onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={cancel} onLostPointerCapture={cancel}
    onClick={event => {
      if (event.target === input.current) return;
      if (suppressClick.current) { event.preventDefault(); event.stopPropagation(); return; }
      if (!container.current?.closest('label')) input.current?.click();
    }}>
    <input ref={input} type="checkbox" role="switch" id={id} checked={checked} onChange={event => onChange(event.target.checked)} disabled={disabled}
      aria-label={ariaLabel} aria-labelledby={ariaLabelledBy} aria-describedby={ariaDescribedBy} />
    <span className="slider" />
  </Tag>;
}
