'use client';

import type { AccentColor } from '../../lib/themeColors';
import type { CSSProperties } from 'react';
import { ThemePreview } from '@thatjoshguy/oneui/composition';
import { HorizontalRadioGroup } from './ui/Preferences';
import { CompoundInput } from './ui/CompoundInput';
import { useSesl } from './ThemeProvider';

const VISUALLY_HIDDEN: CSSProperties = { position: 'absolute', width: 1, height: 1, margin: -1, padding: 0, overflow: 'hidden', clip: 'rect(0 0 0 0)', whiteSpace: 'nowrap', border: 0 };

export default function ThemeChoices({ value, onChange, accent }: { value: 'auto' | 'light' | 'dark'; onChange: (value: 'auto' | 'light' | 'dark') => void; accent: AccentColor }) {
  const sesl = useSesl();
  return <HorizontalRadioGroup label="Theme" className="theme-cards" optionProps={option => ({ className: 'theme-card', 'data-theme-option': option })}
    options={['auto', 'light', 'dark'] as const} value={value} onChange={onChange} render={(option, _, input) => <>
      <div className="theme-card-preview" data-smooth-corners><ThemePreview theme={option} accent={accent} /></div>
      <span className="theme-card-label">{option === 'auto' ? 'Auto' : option === 'light' ? 'Light' : 'Dark'}</span>
      <CompoundInput type="radio" style={sesl ? undefined : VISUALLY_HIDDEN} {...input} />
      {!sesl && <div className="theme-card-radio" aria-hidden="true" />}
    </>} />;
}
