'use client';

import { ACCENT_COLORS, ACCENT_DARK_BACKGROUNDS, ACCENT_DARK_CONTAINER_BACKGROUNDS, ACCENT_LIGHT_BACKGROUNDS, ACCENT_LIGHT_CONTAINER_BACKGROUNDS, type AccentColor } from '../../lib/themeColors';
import { useId, type CSSProperties } from 'react';
import { HorizontalRadioGroup } from './ui/Preferences';
import { CompoundInput } from './ui/CompoundInput';
import { useSesl } from './ThemeProvider';

const VISUALLY_HIDDEN: CSSProperties = { position: 'absolute', width: 1, height: 1, margin: -1, padding: 0, overflow: 'hidden', clip: 'rect(0 0 0 0)', whiteSpace: 'nowrap', border: 0 };

function ThemePreviewLight({ accent }: { accent: AccentColor }) {
  const bg = ACCENT_LIGHT_BACKGROUNDS[accent];
  const panel = ACCENT_LIGHT_CONTAINER_BACKGROUNDS[accent];
  const dot = `var(--custom-accent, ${ACCENT_COLORS[accent]})`;
  return (
    <svg viewBox="0 0 160 112" fill="none" xmlns="http://www.w3.org/2000/svg">
      <rect width="160" height="112" rx="16" fill={bg}/>
      <rect x="14" y="14" width="132" height="84" rx="12" fill={panel}/>
      <circle cx="34" cy="42" r="7" fill={dot}/>
      <rect x="50" y="37" width="78" height="10" rx="5" fill="#CCCCD0"/>
      <circle cx="34" cy="66" r="7" fill={dot}/>
      <rect x="50" y="61" width="58" height="10" rx="5" fill="#CCCCD0"/>
    </svg>
  );
}

function ThemePreviewDark({ accent }: { accent: AccentColor }) {
  const bg = ACCENT_DARK_BACKGROUNDS[accent];
  const panel = ACCENT_DARK_CONTAINER_BACKGROUNDS[accent];
  const dot = `var(--custom-accent, ${ACCENT_COLORS[accent]})`;
  return (
    <svg viewBox="0 0 160 112" fill="none" xmlns="http://www.w3.org/2000/svg">
      <rect width="160" height="112" rx="16" fill={bg}/>
      <rect x="14" y="14" width="132" height="84" rx="12" fill={panel}/>
      <circle cx="34" cy="42" r="7" fill={dot}/>
      <rect x="50" y="37" width="78" height="10" rx="5" fill="#3A3A3E"/>
      <circle cx="34" cy="66" r="7" fill={dot}/>
      <rect x="50" y="61" width="58" height="10" rx="5" fill="#3A3A3E"/>
    </svg>
  );
}

function ThemePreviewAuto({ accent }: { accent: AccentColor }) {
  const id = useId();
  const lightBg = ACCENT_LIGHT_BACKGROUNDS[accent];
  const lightContainer = ACCENT_LIGHT_CONTAINER_BACKGROUNDS[accent];
  const darkBg = ACCENT_DARK_BACKGROUNDS[accent];
  const darkContainer = ACCENT_DARK_CONTAINER_BACKGROUNDS[accent];
  const dot = `var(--custom-accent, ${ACCENT_COLORS[accent]})`;
  return (
    <svg viewBox="0 0 160 112" fill="none" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <clipPath id={`${id}-left`}><polygon points="0,0 100,0 60,112 0,112"/></clipPath>
        <clipPath id={`${id}-right`}><polygon points="100,0 160,0 160,112 60,112"/></clipPath>
      </defs>
      <g clipPath={`url(#${id}-left)`}>
        <rect width="160" height="112" rx="16" fill={lightBg}/>
        <rect x="14" y="14" width="132" height="84" rx="12" fill={lightContainer}/>
        <circle cx="34" cy="42" r="7" fill={dot}/>
        <rect x="50" y="37" width="78" height="10" rx="5" fill="#CCCCD0"/>
        <circle cx="34" cy="66" r="7" fill={dot}/>
        <rect x="50" y="61" width="58" height="10" rx="5" fill="#CCCCD0"/>
      </g>
      <g clipPath={`url(#${id}-right)`}>
        <rect width="160" height="112" rx="16" fill={darkBg}/>
        <rect x="14" y="14" width="132" height="84" rx="12" fill={darkContainer}/>
        <circle cx="34" cy="42" r="7" fill={dot}/>
        <rect x="50" y="37" width="78" height="10" rx="5" fill="#3A3A3E"/>
        <circle cx="34" cy="66" r="7" fill={dot}/>
        <rect x="50" y="61" width="58" height="10" rx="5" fill="#3A3A3E"/>
      </g>
    </svg>
  );
}

export default function ThemeChoices({ value, onChange, accent }: { value: 'auto' | 'light' | 'dark'; onChange: (value: 'auto' | 'light' | 'dark') => void; accent: AccentColor }) {
  const sesl = useSesl();
  return <HorizontalRadioGroup label="Theme" className="theme-cards" optionProps={option => ({ className: 'theme-card', 'data-theme-option': option })}
    options={['auto', 'light', 'dark'] as const} value={value} onChange={onChange} render={(option, _, input) => <>
      <div className="theme-card-preview" data-smooth-corners>{option === 'auto' ? <ThemePreviewAuto accent={accent} /> : option === 'light' ? <ThemePreviewLight accent={accent} /> : <ThemePreviewDark accent={accent} />}</div>
      <span className="theme-card-label">{option === 'auto' ? 'Auto' : option === 'light' ? 'Light' : 'Dark'}</span>
      <CompoundInput type="radio" style={sesl ? undefined : VISUALLY_HIDDEN} {...input} />
      {!sesl && <div className="theme-card-radio" aria-hidden="true" />}
    </>} />;
}
