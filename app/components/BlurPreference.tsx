'use client';

import { useState } from 'react';
import { useTheme } from './ThemeProvider';
import { CheckboxRow, SwitchScreenRow, SwitchRow } from './ui/Rows';
import { SeekBar } from './ui/SeekBar';
import ConfirmDialog from './ui/ConfirmDialog';
import { defaultQuality, type BlurQuality } from './useBlurQuality';

export default function BlurPreference({ preview = false }: { preview?: boolean }) {
  const { blurEnabled, setBlurEnabled, blurQuality, seslRedesign, hydrated } = useTheme();
  const [previewStrength, setPreviewStrength] = useState<number | null>(null);
  const [sample, setSample] = useState(defaultQuality);
  const [checked, setChecked] = useState(true);
  const [draft, setDraft] = useState<BlurQuality | null>(null);
  const quality = preview ? sample : hydrated ? blurQuality.quality : defaultQuality;
  if (!seslRedesign) return <SwitchRow id="progressive-blur-toggle" checked={blurEnabled} onChange={setBlurEnabled}
    label="Blur effects" description="Enable or disable the blur effects on scroll" />;
  return <>
    <SwitchScreenRow id={preview ? 'demo-blur' : 'progressive-blur-toggle'} label="Blur effects"
      description={`Strength ${quality.strength}%${quality.adaptive ? ' · Adaptive' : ''}`}
      checked={preview ? checked : blurEnabled} onChange={preview ? setChecked : setBlurEnabled}
      onOpen={() => { setPreviewStrength(null); setDraft(quality); }} />
    {draft && <ConfirmDialog sheet title="Blur effects" onCancel={() => setDraft(null)}
      onConfirm={() => { (preview ? setSample : blurQuality.save)(draft); setDraft(null); }}>
      <div className="ui-blur-preview" data-smooth-corners aria-hidden="true">
        <span style={{ backdropFilter: `blur(${(previewStrength ?? draft.strength) * .15}px)`, WebkitBackdropFilter: `blur(${(previewStrength ?? draft.strength) * .15}px)` }} />
      </div>
      <SeekBar onPreview={setPreviewStrength} label="Strength" min={25} max={100} step={5} value={draft.strength}
        format={value => Math.round(value) + '%'} onChange={strength => setDraft({ ...draft, strength })} />
      <CheckboxRow label="Adaptive blur" description="Reduce blur if scrolling becomes slow."
        checked={draft.adaptive} onChange={adaptive => setDraft({ ...draft, adaptive })} />
    </ConfirmDialog>}
  </>;
}
