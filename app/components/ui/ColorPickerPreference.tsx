'use client';

import { useState, type CSSProperties, type PointerEvent } from 'react';
import { fromHex, toHex, type HSV } from '../../../lib/colorSpectrum';
import { localPreferences } from '../../../lib/browserStorage';
import { ACCENT_COLORS, isAccentHex } from '../../../lib/themeColors';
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

const recentKey = 'recentAccentColors';
const swatches = [...Object.values(ACCENT_COLORS), '#ff9f43', '#ffc436', '#55bb66', '#00a6c9', '#7054cc', '#ed589b', '#af7660'];

function recentColors(): string[] {
  try {
    const stored: unknown = JSON.parse(localPreferences.getItem(recentKey) ?? '[]');
    return Array.isArray(stored) ? stored.filter(c => typeof c === 'string' && isAccentHex(c)).slice(0, 5) : [];
  } catch { return []; }
}

function Swatches({ label, colors, value, choose }: {
  label: string; colors: string[]; value: string; choose: (color: string) => void;
}) {
  return <div role="group" className="ui-swatches" aria-label={label}>
    {colors.map(color => <button key={color} type="button" aria-label={color.toUpperCase()}
      aria-pressed={color === value} onClick={() => choose(color)}>
      <span style={{ backgroundColor: color }} />
    </button>)}
  </div>;
}

function Spectrum({ hsv, change, preview }: {
  hsv: HSV; change: (value: HSV) => void; preview: (color: string | null) => void;
}) {
  const { hue, saturation, brightness } = hsv;
  function pick(event: PointerEvent<HTMLDivElement>) {
    const rect = event.currentTarget.getBoundingClientRect();
    const unit = (n: number) => Math.min(1, Math.max(0, n));
    change({ hue: unit((event.clientX - rect.left) / rect.width) * 360,
      saturation: unit((event.clientY - rect.top) / rect.height) * 100, brightness });
  }
  return <div className="ui-spectrum" style={{ '--bright-color': toHex({ ...hsv, brightness: 100 }) } as CSSProperties}>
    <div className="ui-spectrum-pad" data-sheet-interactive role="group" aria-label="Color spectrum"
      onPointerDown={event => {
        if (!event.isPrimary || event.button !== 0) return;
        event.currentTarget.setPointerCapture(event.pointerId);
        pick(event);
      }}
      onPointerMove={event => { if (event.currentTarget.hasPointerCapture(event.pointerId)) pick(event); }}>
      <span style={{ left: hue / 3.6 + '%', top: saturation + '%', backgroundColor: toHex(hsv) }} />
      <input type="range" aria-label="Hue" max={360} value={Math.round(hue)}
        onChange={event => change({ ...hsv, hue: event.target.valueAsNumber })} />
      <input type="range" aria-label="Saturation" max={100} value={Math.round(saturation)}
        onChange={event => change({ ...hsv, saturation: event.target.valueAsNumber })} />
    </div>
    <SeekBar label="Brightness" min={0} max={100} value={Math.round(brightness)} format={n => Math.round(n) + '%'}
      onChange={n => change({ ...hsv, brightness: n })}
      onPreview={n => preview(n === null ? null : toHex({ ...hsv, brightness: n }))} />
  </div>;
}

function ColorEditor({ initial, onChange, onCancel }: Omit<Props, 'value'> & { onCancel: () => void }) {
  const [mode, setMode] = useState<'rgb' | 'spectrum' | 'hex'>('rgb');
  const [hsv, setHsv] = useState(() => fromHex(initial));
  const [recent] = useState(recentColors);
  const [input, setInput] = useState(initial);
  const [preview, setPreview] = useState<string | null>(null);
  const color = toHex(hsv);
  const valid = isAccentHex(input);
  function edit(next: string) {
    setInput(next);
    if (isAccentHex(next)) setHsv(fromHex(next, hsv.hue));
  }
  function apply() {
    if (!valid) return;
    localPreferences.setItem(recentKey, JSON.stringify([color, ...recentColors().filter(c => c !== color)].slice(0, 5)));
    onChange(color);
  }
  return <ConfirmDialog sheet title="Custom color" onCancel={onCancel} confirmDisabled={!valid} onConfirm={apply}>
    <div className="ui-color-preview" data-smooth-corners aria-hidden="true">
      <span style={{ backgroundColor: initial }} /><span style={{ backgroundColor: preview ?? color }} />
    </div>
    <Swatches label="Color swatches" colors={swatches} value={color} choose={edit} />
    <Subtabs label="Color input" options={[{ id: 'rgb', label: 'Sliders' }, { id: 'spectrum', label: 'Spectrum' }, { id: 'hex', label: 'Hex code' }]}
      value={mode} onChange={next => { setInput(color); setPreview(null); setMode(next); }}>
      <div className="ui-color-editor">
        <div inert={mode !== 'rgb'}>{['Red', 'Green', 'Blue'].map((label, index) => {
          const offset = 1 + index * 2;
          const replace = (n: number) => color.slice(0, offset) + Math.round(n).toString(16).padStart(2, '0') + color.slice(offset + 2);
          return <SeekBar key={label} label={label} value={parseInt(color.slice(offset, offset + 2), 16)}
            min={0} max={255} format={n => String(Math.round(n))} onChange={n => edit(replace(n))}
            onPreview={n => setPreview(n === null ? null : replace(n))} />;
        })}</div>
        <div inert={mode !== 'spectrum'}>
          <Spectrum hsv={hsv} change={next => { setHsv(next); setInput(toHex(next)); }} preview={setPreview} />
        </div>
        <div inert={mode !== 'hex'}>
          <EditText label="Hex color" value={input} maxLength={7} autoComplete="off" spellCheck={false}
            onChange={event => edit(event.target.value)} error={valid ? undefined : 'Enter six digits after #, such as #387AFF.'} />
        </div>
      </div>
    </Subtabs>
    {!!recent.length && <>
      <h3 className="ui-subheader">Recent colors</h3>
      <Swatches label="Recent colors" colors={recent} value={color} choose={edit} />
    </>}
  </ConfirmDialog>;
}
