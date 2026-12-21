'use client';

import { useState } from 'react';
import dynamic from 'next/dynamic';
import { ActionRow } from './Rows';

const ColorEditor = dynamic(() => import('./ColorEditor'));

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
