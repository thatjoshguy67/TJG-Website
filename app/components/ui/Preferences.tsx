'use client';

import { useId, useState, type ComponentProps, type ReactNode } from 'react';
import { Add, Minus, Refresh, ListFilter } from '@thatjoshguy/oneui-icons';
import { ActionRow, CheckboxRow, SwitchRow } from './Rows';
import { Button } from './Button';
import Spinner from './Spinner';
import { SeekBar } from './SeekBar';
import { LinearProgress } from './Controls';
import ConfirmDialog from './ConfirmDialog';

export function SwitchBar({ label, checked, onChange }: {
  label: string; checked: boolean; onChange: (enabled: boolean) => void;
}) {
  const id = useId();
  return <SwitchRow className="ui-switch-bar" id={id} label={label} checked={checked} onChange={onChange} />;
}

export function HorizontalRadioGroup<T extends string>({ label, options, value, onChange, render, className, optionProps, inputName }: {
  label: string; options: readonly T[]; value: T | null; onChange: (value: T) => void;
  render: (option: T, selected: boolean, input: { name: string; value: T; checked: boolean; onChange: () => void }) => ReactNode;
  className: string; optionProps?: (value: T) => ComponentProps<'label'>; inputName?: string;
}) {
  const name = useId();
  return <div className={className} role="radiogroup" aria-label={label}>
    {options.map(option => {
      const selected = value === option;
      const props = optionProps?.(option);
      return <label key={option} {...props} className={[props?.className, selected && 'selected'].filter(Boolean).join(' ')}>
        {render(option, selected, { name: inputName ?? name, value: option, checked: selected, onChange: () => onChange(option) })}
      </label>;
    })}
  </div>;
}

export function UpdatingPreference({ status, ...props }: ComponentProps<typeof ActionRow> & { status: string }) {
  return <ActionRow {...props} value={<span role="status" aria-atomic="true">{status}</span>} />;
}

type Option<T> = { value: T; label: string };

/** The parent keeps filtering with the applied set until the user confirms. */
export function MultiSelectPreference<T extends string>({ label, options, value, onChange, status, allLabel = 'All' }: {
  label: string; options: readonly Option<T>[]; value: readonly T[];
  onChange: (next: T[]) => void; status?: string; allLabel?: string;
}) {
  const [draft, setDraft] = useState<T[] | null>(null);
  const all = options.map(option => option.value);
  const summary = value.length === all.length ? allLabel
    : options.filter(option => value.includes(option.value)).map(option => option.label).join(', ');
  return <>
    <UpdatingPreference label={label} status={status ? summary + ' · ' + status : summary}
      trailing={<ListFilter data-icon-motion="filter" size={24} aria-hidden="true" color="currentColor" />}
      aria-haspopup="dialog" onClick={() => setDraft([...value])} />
    {draft && <ConfirmDialog sheet title={label} onCancel={() => setDraft(null)}
      neutral={{ label: 'Select all', onClick: () => setDraft(all) }}
      onConfirm={() => { onChange(draft.length ? draft : all); setDraft(null); }}>
      <LinearProgress label={label + ' selected'} max={all.length} value={draft.length} />
      {options.map(option => <CheckboxRow key={option.value} label={option.label}
        checked={draft.includes(option.value)} onChange={checked => setDraft(checked
          ? [...draft, option.value] : draft.filter(item => item !== option.value))} />)}
      {!draft.length && <p className="ui-caption" role="status">No filters selected. All options will be shown.</p>}
    </ConfirmDialog>}
  </>;
}

export function SeekBarPreference({ presets, defaultValue, ...props }: ComponentProps<typeof SeekBar> & {
  presets: readonly Option<number>[]; defaultValue: number;
}) {
  const { value, min, max, label, onChange, step = 1, disabled } = props;
  const choices = presets.map(preset => ({ value: String(preset.value), label: preset.label }));
  if (!presets.some(preset => preset.value === value)) choices.push({ value: String(value), label: 'Custom' });
  return <div className="ui-seek-preference">
    <div className="ui-seek-adjust">
      <Button emphasis="low" aria-label={'Decrease ' + label} disabled={disabled || value <= min}
        onClick={() => onChange(Math.max(min, value - step))}><Minus data-icon-motion="minus" size={20} aria-hidden="true" /></Button>
      <SeekBar {...props} />
      <Button emphasis="low" aria-label={'Increase ' + label} disabled={disabled || value >= max}
        onClick={() => onChange(Math.min(max, value + step))}><Add data-icon-motion="add" size={20} aria-hidden="true" /></Button>
    </div>
    <div className="ui-seek-presets">
      <Spinner narrow label={label + ' preset'} disabled={disabled} options={choices} value={String(value)}
        onChange={next => onChange(Number(next))} />
      <Button emphasis="low" disabled={disabled || value === defaultValue} onClick={() => onChange(defaultValue)}>
        <Refresh data-icon-motion="refresh" size={18} aria-hidden="true" />Reset
      </Button>
    </div>
  </div>;
}
