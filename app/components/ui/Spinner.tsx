'use client';

import { useId, type ReactNode } from 'react';
import { useSesl } from '../ThemeProvider';
import Menu from './Menu';

export default function Spinner({ label, value, options, onChange, disabled, narrow, leadingIcon }: {
  label: string; value: string; options: readonly { value: string; label: string }[];
  onChange: (value: string) => void; disabled?: boolean; narrow?: boolean; leadingIcon?: ReactNode;
}) {
  const id = useId();
  if (!useSesl()) return <select aria-label={label} value={value} disabled={disabled}
    onChange={event => onChange(event.target.value)}>
    {options.map(item => <option key={item.value} value={item.value}>{item.label}</option>)}
  </select>;
  return <Menu label={label} placement="overlap" items={options.map(item => ({
    id: item.value, label: item.label, kind: 'radio', checked: item.value === value,
    onSelect: () => onChange(item.value),
  }))} trigger={props => (
    <button {...props} className="ui-spinner" data-narrow={narrow || undefined}
      disabled={disabled} aria-label={label} aria-describedby={id}>
      {leadingIcon}
      <span id={id}>{options.find(item => item.value === value)?.label}</span>
      {!leadingIcon && <svg data-icon-motion="down" width="22" height="24" viewBox="0 0 22 24" aria-hidden="true">
        <path fill="currentColor" d="M6 10a.75.75 0 0 1 .56-1.25h8.88A.75.75 0 0 1 16 10l-4.44 4.95a.75.75 0 0 1-1.12 0Z" />
      </svg>}
    </button>
  )} />;
}
