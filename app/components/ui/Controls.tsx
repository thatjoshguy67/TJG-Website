'use client';

import { useId, useLayoutEffect, useRef, useState, type InputHTMLAttributes, type ReactNode } from 'react';
import { SearchClearIcon } from './SearchIcons';
import { useSesl } from '../ThemeProvider';

export function Badge({ count, label = 'New', dot = false, host = 'row' }: {
  count?: number; label?: string; dot?: boolean; host?: 'row' | 'menu' | 'tab' | 'navigation';
}) {
  const digits = count === undefined ? 'N' : count > 99 && host !== 'menu' ? '99+' : String(Math.min(99, count));
  return <span data-badge-host={host} style={host === 'menu' && !dot ? { minWidth: 13 + digits.length * 4 } : undefined} role="img" aria-label={count === undefined ? label : String(count)}
    className={dot ? 'ui-row-dot' : 'ui-badge'}>{dot ? null : digits}</span>;
}

export function ClearButton({ label, onClear, hidden = false }: {
  label: string; onClear: () => void; hidden?: boolean;
}) {
  return <button type="button" className="ui-clear" aria-label={label} disabled={hidden} aria-hidden={hidden}
    onMouseDown={event => event.preventDefault()}
    onClick={event => { event.stopPropagation(); onClear(); }}>
    <SearchClearIcon />
  </button>;
}

export function EditText({ label, error, onClear, ...props }: InputHTMLAttributes<HTMLInputElement> & {
  label: string; error?: string; onClear?: () => void;
}) {
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const inputId = props.id ?? id;
  const description = [props['aria-describedby'], error && id + '-error'].filter(Boolean).join(' ');
  return <div className="ui-edit">
    {!props['aria-labelledby'] && <label htmlFor={inputId}>{label}</label>}
    <div className="ui-edit-field">
      <input {...props} ref={input} id={inputId} aria-invalid={!!error} aria-describedby={description || undefined} />
      {onClear && <ClearButton label={`Clear ${label}`} hidden={props.disabled || props.readOnly || !props.value}
        onClear={() => { onClear(); input.current?.focus({ preventScroll: true }); }} />}
    </div>
    {error && <span id={id + '-error'} role="alert">{error}</span>}
  </div>;
}

export function CircularProgress({ label, value, max = 100 }: { label: string; value: number; max?: number }) {
  const limit = max > 0 ? max : 1;
  const current = Math.max(0, Math.min(limit, value));
  return <svg className="ui-progress-ring" width="24" height="24" viewBox="0 0 24 24" fill="none"
    role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={limit} aria-valuenow={current}>
    <circle cx="12" cy="12" r="10" strokeWidth="3" stroke="var(--sesl-sys-outline-low)" />
    <circle cx="12" cy="12" r="10" strokeWidth="3" stroke="currentColor" strokeLinecap="round" pathLength="100"
      transform="rotate(-90 12 12)" strokeDasharray="100" strokeDashoffset={100 - 100 * current / limit} />
  </svg>;
}

export function LinearProgress({ label, value, max = 100 }: { label: string; value?: number; max?: number }) {
  if (!useSesl()) return value === undefined ? <p role="status">{label}…</p>
    : <progress className="ui-progress" aria-label={label} max={max} value={value} />;
  const limit = max > 0 ? max : 1;
  const current = value === undefined ? undefined : Math.max(0, Math.min(limit, value));
  return <span role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={limit}
    aria-valuenow={current} className="ui-progress">
    <span style={current === undefined ? undefined : { transform: `scaleX(${current / limit})` }} />
  </span>;
}

export function Subtabs<T extends string>({ label, options, value, onChange, children }: {
  label: string; options: readonly { id: T; label: ReactNode; description?: ReactNode }[]; value: T;
  onChange: (id: T) => void; children: ReactNode;
}) {
  const id = useId();
  const tabs = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const list = tabs.current!;
    function reveal() {
      const active = list.querySelector('[aria-selected=true]');
      if (!active || list.scrollWidth <= list.clientWidth) return;
      const chip = active.getBoundingClientRect();
      const box = list.getBoundingClientRect();
      if (chip.left < box.left || chip.right > box.right) list.scrollLeft += chip.left - box.left + (chip.width - box.width) / 2;
    }
    reveal();
    const observer = new ResizeObserver(reveal);
    observer.observe(list);
    return () => observer.disconnect();
  }, [value]);
  return <>
    <div className="ui-tab-width">
    <div ref={tabs} role="tablist" aria-label={label} className="ui-subtabs" data-secondary={options.some(option => option.description) || undefined}>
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
        }}>{option.label}{option.description && <small>{option.description}</small>}</button>)}
    </div>
    </div>
    <div id={id} role="tabpanel" aria-labelledby={id + value}>{children}</div>
  </>;
}

export function ExpandableGroup({ label, children, onCollapse, leading, description }: {
  label: ReactNode; children: ReactNode; onCollapse?: () => void; leading?: ReactNode; description?: ReactNode;
}) {
  const [expanded, setExpanded] = useState(false);
  const id = useId();
  const trigger = useRef<HTMLButtonElement>(null);
  const icon = useRef<HTMLSpanElement>(null);
  const fade = useRef<Animation | null>(null);
  function toggle() {
    if (expanded) onCollapse?.();
    const node = icon.current;
    if (node) {
      fade.current?.cancel();
      if (node.animate && window.matchMedia('(prefers-reduced-motion: no-preference)').matches) {
        // Swap sides while the contact icon is invisible, without duplicating its SVG.
        const start = expanded ? 'var(--action-icon-end)' : '0px';
        const end = expanded ? '0px' : 'var(--action-icon-end)';
        const hidden = { opacity: 0, scale: '.85', filter: 'blur(5px)' };
        fade.current = node.animate([
          { insetInlineStart: start, opacity: 1, scale: '1', filter: 'blur(0px)' },
          { ...hidden, insetInlineStart: start, offset: .4 },
          { ...hidden, insetInlineStart: end, offset: .5 },
          { insetInlineStart: end, opacity: 1, scale: '1', filter: 'blur(0px)' },
        ], 400);
      }
    }
    setExpanded(!expanded);
  }
  return <div className="ui-expand" data-smooth-corners data-action-row={leading ? '' : undefined}
    onKeyDown={event => {
      if (!leading || !expanded || event.key !== 'Escape') return;
      event.stopPropagation();
      trigger.current?.focus();
      toggle();
    }}>
    <button ref={trigger} type="button" className="ui-row ui-row-interactive" aria-expanded={expanded} aria-controls={id}
      onClick={toggle}>
      <span className="ui-row-inner">
        {leading && <span ref={icon} className="ui-row-leading" aria-hidden="true">{leading}</span>}
        <span className="ui-row-content"><span className="ui-row-title">{leading ? <span>{label}</span> : label}</span>
          {description && <span className="ui-row-summary">{description}</span>}
        </span>
        <svg data-icon-motion="down" width="24" height="24" viewBox="0 0 24 24" aria-hidden="true">
          <path d="m6 9 6 6 6-6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </span>
    </button>
    <div id={id} inert={!expanded} aria-hidden={!expanded}><div>{children}</div></div>
  </div>;
}
