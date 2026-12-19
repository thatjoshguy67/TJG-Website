'use client';

import { useRef, useState, type CSSProperties, type PointerEvent } from 'react';

/** SeslSeekBar. Keep keyboard and assistive technology on the native range. */
export function SeekBar({ label, min, max, step = 1, value, mode = 'expand', disabled, warningAt, format = String, onPreview, onChange }: {
  label: string; min: number; max: number; step?: number; value: number;
  mode?: 'normal' | 'expand' | 'level'; disabled?: boolean; warningAt?: number;
  onPreview?: (n: number | null) => void; format?: (n: number) => string; onChange: (n: number) => void;
}) {
  const track = useRef<HTMLSpanElement>(null);
  const drag = useRef<{ id: number; left: number; width: number; rtl: boolean } | null>(null);
  const [preview, setPreview] = useState<number | null>(null);
  const [pointerFocus, setPointerFocus] = useState(false);
  const shown = preview ?? value;
  const intervals = Math.round((max - min) / step);
  const ticks = mode === 'level' && intervals > 0 && intervals <= 50 ? intervals + 1 : 0;
  const warning = warningAt !== undefined && shown >= warningAt;
  function updatePreview(next: number | null) {
    setPreview(next);
    onPreview?.(next);
  }
  function read(x: number) {
    const { left, width, rtl } = drag.current!;
    const fraction = Math.max(0, Math.min(1, (x - left) / width));
    return min + (rtl ? 1 - fraction : fraction) * (max - min);
  }
  function begin(event: PointerEvent<HTMLInputElement>) {
    if (disabled || !event.isPrimary || event.button !== 0) return;
    // WebKit quantizes the native track before the first input event.
    event.preventDefault();
    const input = event.currentTarget;
    // WebKit can keep :focus-visible after focusing the range during a drag.
    setPointerFocus(true);
    input.focus({ preventScroll: true });
    input.setPointerCapture(event.pointerId);
    const { left, width } = track.current!.getBoundingClientRect();
    drag.current = { id: event.pointerId, left, width, rtl: getComputedStyle(input).direction === 'rtl' };
    updatePreview(read(event.clientX));
  }
  function cancel() {
    if (!drag.current) return;
    drag.current = null;
    updatePreview(null);
  }
  function release(event: PointerEvent<HTMLInputElement>) {
    if (event.pointerId !== drag.current?.id) return;
    const raw = read(event.clientX);
    cancel();
    onChange(Math.min(max, min + Math.round((raw - min) / step) * step));
  }
  return <label className="ui-seek" data-mode={mode} data-warning={warning || undefined}>
    <span>{label}</span><span aria-hidden="true">{format(shown)}</span>
    <span className="ui-seek-control" data-tracking={preview !== null || undefined} data-pointer-focus={pointerFocus || undefined}>
      <input type="range" disabled={disabled} min={min} max={max} step={preview === null ? step : 'any'}
        value={shown} aria-label={label} aria-valuetext={format(shown)}
        onPointerDown={begin} onPointerMove={event => {
          if (drag.current?.id === event.pointerId) updatePreview(read(event.clientX));
        }}
        onPointerUp={release} onPointerCancel={cancel} onLostPointerCapture={cancel}
        onKeyDown={() => setPointerFocus(false)} onBlur={() => { setPointerFocus(false); cancel(); }}
        onChange={event => { if (!drag.current) onChange(event.currentTarget.valueAsNumber); }} />
      <span className="ui-seek-track" aria-hidden="true" ref={track}
        style={{ '--seek-progress': (shown - min) / (max - min) } as CSSProperties}>
        <span />
        {ticks > 0 && <span className="ui-seek-ticks">
          {Array.from({ length: ticks }, (_, i) => <i key={i} />)}
        </span>}
      </span>
    </span>
  </label>;
}
