'use client';

import { useId, useState, type InputHTMLAttributes, type ReactNode } from 'react';
import { useSesl } from '../ThemeProvider';

export function Badge({ count, label = 'New', dot = false }: { count?: number; label?: string; dot?: boolean }) {
  return <span role="img" aria-label={count === undefined ? label : String(count)}
    className={dot ? 'ui-row-dot' : 'ui-badge'}>{dot ? null : count === undefined ? 'N' : count > 99 ? '99+' : count}</span>;
}

export function EditText({ label, error, ...props }: InputHTMLAttributes<HTMLInputElement> & { label: string; error?: string }) {
  const id = useId();
  return <label className="ui-edit">
    <span>{label}</span>
    <input {...props} aria-invalid={!!error} aria-describedby={error ? id : undefined} />
    {error && <span id={id} role="alert">{error}</span>}
  </label>;
}

export function LinearProgress({ label, value, max = 100 }: { label: string; value?: number; max?: number }) {
  const sesl = useSesl();
  if (!sesl && value === undefined) return <p role="status">{label}…</p>;
  return <progress className="ui-progress" aria-label={label} max={max} value={value} />;
}

export function SeekBar({ label, min, max, step = 1, value, format = String, onChange }: {
  label: string; min: number; max: number; step?: number; value: number;
  format?: (n: number) => string; onChange: (n: number) => void;
}) {
  return <label className="ui-seek">
    <span>{label}</span><span aria-hidden="true">{format(value)}</span>
    <input type="range" min={min} max={max} step={step} value={value} aria-label={label}
      aria-valuetext={format(value)} onChange={event => onChange(event.currentTarget.valueAsNumber)}
      style={{ backgroundSize: `${100 * (value - min) / (max - min)}% var(--track), 100% var(--track)` }} />
  </label>;
}

export function Subtabs<T extends string>({ label, options, value, onChange, children }: {
  label: string; options: readonly { id: T; label: ReactNode }[]; value: T;
  onChange: (id: T) => void; children: ReactNode;
}) {
  const id = useId();
  return <>
    <div role="tablist" aria-label={label} className="ui-subtabs">
      {options.map((option, index) => <button key={option.id} id={id + option.id} type="button"
        role="tab" aria-selected={value === option.id} aria-controls={id} tabIndex={value === option.id ? 0 : -1}
        onClick={() => onChange(option.id)} onKeyDown={event => {
          const rtl = getComputedStyle(event.currentTarget).direction === 'rtl';
          const delta = (event.key === 'ArrowRight' ? 1 : -1) * (rtl ? -1 : 1);
          const target = event.key === 'Home' ? 0 : event.key === 'End' ? options.length - 1
            : ['ArrowLeft', 'ArrowRight'].includes(event.key) ? (index + delta + options.length) % options.length : -1;
          if (target < 0) return;
          event.preventDefault();
          onChange(options[target].id);
          document.getElementById(id + options[target].id)?.focus();
        }}>{option.label}</button>)}
    </div>
    <div id={id} role="tabpanel" aria-labelledby={id + value}>{children}</div>
  </>;
}

export function ExpandableGroup({ label, children }: { label: ReactNode; children: ReactNode }) {
  const [expanded, setExpanded] = useState(false);
  const id = useId();
  return <div className="ui-expand">
    <button type="button" className="ui-row ui-row-interactive" aria-expanded={expanded} aria-controls={id}
      onClick={() => setExpanded(!expanded)}>
      <span className="ui-row-inner"><span className="ui-row-content ui-row-title">{label}</span>
        <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true">
          <path d="m6 9 6 6 6-6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </span>
    </button>
    <div id={id} inert={!expanded}><div>{children}</div></div>
  </div>;
}
