'use client';

import { useState } from 'react';
import { isAccentHex } from '../../../lib/themeColors';
import { EditText, Subtabs } from './Controls';
import { ActionRow } from './Rows';
import { SeekBar } from './SeekBar';
import ConfirmDialog from './ConfirmDialog';

type Props = { value: string | null; initial: string; onChange: (color: string) => void };

export default function ColorPickerPreference({ value, initial, onChange }: Props) {
  const [open, setOpen] = useState(false);
  return <>
    <ActionRow label="Custom color" value={value?.toUpperCase()} aria-haspopup="dialog"
      trailing={<span className="ui-color-sample" style={{ backgroundColor: value ?? initial }} />}
      onClick={() => setOpen(true)} />
    {open && <ColorEditor initial={value ?? initial} onCancel={() => setOpen(false)}
      onChange={hex => { onChange(hex); setOpen(false); }} />}
  </>;
}

function ColorEditor({ initial, onChange, onCancel }: Omit<Props, 'value'> & { onCancel: () => void }) {
  const [mode, setMode] = useState<'rgb' | 'hex'>('rgb');
  const [color, setColor] = useState(initial);
  const [input, setInput] = useState(initial);
  const [preview, setPreview] = useState<string | null>(null);
  const valid = isAccentHex(input);
  function edit(next: string) {
    setInput(next);
    if (isAccentHex(next)) setColor(next.toLowerCase());
  }
  return <ConfirmDialog sheet title="Custom color" onCancel={onCancel} confirmDisabled={!valid}
    onConfirm={() => onChange(color)}>
    <div className="ui-color-preview" data-smooth-corners aria-hidden="true">
      <span style={{ backgroundColor: initial }} /><span style={{ backgroundColor: preview ?? color }} />
    </div>
    <Subtabs label="Color input" options={[{ id: 'rgb', label: 'Sliders' }, { id: 'hex', label: 'Hex code' }]}
      value={mode} onChange={next => { setInput(color); setMode(next); }}>
      <div className="ui-color-editor">
        <div inert={mode !== 'rgb'}>{['Red', 'Green', 'Blue'].map((label, index) => {
          const offset = 1 + index * 2;
          const replace = (n: number) => color.slice(0, offset) + Math.round(n).toString(16).padStart(2, '0') + color.slice(offset + 2);
          return <SeekBar key={label} label={label} value={parseInt(color.slice(offset, offset + 2), 16)}
            min={0} max={255} format={n => String(Math.round(n))} onChange={n => edit(replace(n))}
            onPreview={n => setPreview(n === null ? null : replace(n))} />;
        })}</div>
        <div inert={mode !== 'hex'}>
          <EditText label="Hex color" value={input} maxLength={7} autoComplete="off" spellCheck={false}
            onChange={event => edit(event.target.value)} error={valid ? undefined : 'Enter six digits after #, such as #387AFF.'} />
        </div>
      </div>
    </Subtabs>
  </ConfirmDialog>;
}
