'use client';

import { useEffect, useState, type CSSProperties } from 'react';
import { Button, Chip } from '../components/ui/Button';
import { CompoundInput } from '../components/ui/CompoundInput';
import Spinner from '../components/ui/Spinner';
import { SeekBar } from '../components/ui/SeekBar';

// One UI Sans Flex fvar coordinates. Optical size is independent of the
// enlarged sample so small text settings can be inspected at the same size.
const defaults = { wght: 400, wdth: 100, GRAD: 0, ROND: 0, opsz: 18, ital: 0 };
type Settings = typeof defaults;
type Axis = keyof Settings;
const axes: [Axis, string, number, number, number][] = [
  ['wght', 'Weight', 100, 900, 1],
  ['wdth', 'Width', 60, 151, 1],
  ['GRAD', 'Grade', -75, 75, 0.5],
  ['ital', 'Italic', 0, 1, 0.01],
  ['ROND', 'Roundness', 0, 100, 1],
  ['opsz', 'Optical size', 8, 144, 1],
];

const presets = [
  // Match the optical spacing specimen in OneUISansFlex.
  { name: 'Thin 9', settings: { wght: 100, wdth: 125, GRAD: -75, ital: 1, ROND: 100, opsz: 144 } },
  { name: 'Wide rounded italic', settings: { wght: 900, wdth: 151, GRAD: 75, ital: 1, ROND: 100, opsz: 18 } },
  { name: 'Narrow rounded italic', settings: { wght: 900, wdth: 60, GRAD: 75, ital: 1, ROND: 100, opsz: 8 } },
  { name: 'Classic wide', settings: { ...defaults, wdth: 125 } },
  { name: 'Expanded', settings: { ...defaults, wght: 540, wdth: 151 } },
  { name: 'Narrow text', settings: { ...defaults, wdth: 60 } },
  { name: 'Narrow Black', settings: { ...defaults, wght: 900, wdth: 60 } },
  { name: 'Rounded Black', settings: { wght: 900, wdth: 60, GRAD: 75, ital: 0, ROND: 100, opsz: 8 } },
  { name: 'Round joins', settings: { wght: 850, wdth: 90, GRAD: 15, ital: 0, ROND: 100, opsz: 18 } },
  { name: 'Caption', settings: { ...defaults, wght: 420, opsz: 8 } },
  { name: 'Black italic', settings: { ...defaults, wght: 900, ital: 1 } },
  { name: 'Heavy condensed italic', settings: { wght: 900, wdth: 80, GRAD: 75, ital: 1, ROND: 0, opsz: 144 } },
  { name: 'Page title', settings: { ...defaults, wght: 600, wdth: 105, opsz: 34 } },
  { name: 'List press', settings: { ...defaults, GRAD: -20, opsz: 17 } },
  { name: 'Mobile tab', settings: { ...defaults, wght: 600, opsz: 10 } },
];

const specimens = [
  { name: 'Spacing', large: 'Open a new window ·', small: 'office · 29.90 · Ångström · Việt ngữ · “quoted”' },
  { name: 'Wide curves', large: 'Open a new\nwindow ·', small: '1234567890' },
  { name: 'Followers', large: 'Followers +68\nacges 23569', small: 'Eight Thousand, Ninety' },
  { name: '6 and 9', large: '69', small: 'Followers +68 · 6969 · 09:46' },
  { name: 'Interface symbols', large: '← → ↔ ✓ ✗\n★ ☆ ♥ ⋯', small: '← Back   Next →   ✓ Done' },
  { name: 'Spacing and pairs', large: 'Œuvre · Æsir\n§ 12', small: '1 234 · 1\u00a0234 · 1\u202f234' },
  { name: 'Fraction lengths', large: '1/32  3/32\n1/1000', small: '1/2 · 1/3 · 3/4 · 12/05/2026' },
  { name: 'Width comparison', large: 'One UI Sans', small: 'oae sg 0689 · minimum wavy' },
  { name: 'Greek and Cyrillic', large: 'Θα ρσ φθ\nФ б в ю Л', small: 'Αναζήτηση · Система · Перевірка' },
  { name: 'Fractions and powers', large: '½ 3/16 x² H₂O', small: '¼ ½ ¾ · 1/4 1/2 3/4 · x² x³' },
  { name: 'Accents', large: 'ffȉ ffǐ ffĭ ffĩ ffī', small: '“ĭ Tȉ  ffï ffì ffî  ffḯ  ﬀḯ  QX QA Q/ f»' },
  { name: 'OpenType', large: 'Office 1/2 3/4', small: 'xx kx ax xa · fi fl ff ffi ffl · 0123456789' },
  { name: 'Identifiers', large: 'Il1 · O0', small: 'Flight L101 · Gate I0\n01:10 · 19:40' },
  { name: 'Ligature pairs', large: 'office · oﬃce', small: 'file · ﬁle   flow · ﬂow\nwaffle · waﬄe   off · oﬀ' },
  { name: 'Punctuation', large: '«loď» · «cieľ»', small: '[Î] · “idő” · puffy · taffy · fluffy' },
  { name: 'Stacked marks', large: 'Ắ Ẵ Ể Ễ Ổ Ỗ', small: 'H́ · ĵ̣ · q̣ · X̄́ · Việt ngữ' },
  { name: 'Figures', large: '09:41 · 80%', small: '1234567890\n0987654321' },
  { name: 'Languages', large: 'Αναζήτηση', small: 'Система · Перевірка · ΕΛ · ΐϋ ΰλ · ЕЛ ДЛ ґї' },
];
const toggles = [
  ['zero', 'Slashed zero'], ['ss01', 'Distinct I, l, 1'],
  ['smcp', 'Small caps'], ['frac', 'Fractions'], ['liga', 'Ligatures'], ['case', 'Caps punctuation'],
] as const;
const initialFeatures = { zero: false, ss01: false, smcp: false, frac: false, liga: true, case: false };

export default function FontPlayground() {
  const [values, setValues] = useState(defaults);
  const [preview, setPreview] = useState<Settings | null>(null);
  const [unavailable, setUnavailable] = useState(false);
  const [copy, setCopy] = useState<'copied' | 'manual' | null>(null);
  const [samples, setSamples] = useState(specimens);
  const [index, setIndex] = useState(0);
  const [options, setOptions] = useState(initialFeatures);
  const [spacing, setSpacing] = useState('');
  const [figures, setFigures] = useState('');
  const [auto, setAuto] = useState(false);
  const [playing, setPlaying] = useState(false);
  const sample = samples[index];
  const shown = preview ?? values;
  const variations = axes.filter(([tag]) => !auto || tag !== 'opsz')
    .map(([tag]) => `"${tag}" ${shown[tag]}`).join(', ');
  const features = [
    ...[spacing, figures].filter(Boolean).map(tag => `"${tag}" 1`),
    ...toggles.filter(([tag]) => options[tag] !== initialFeatures[tag])
      .map(([tag]) => `"${tag}" ${Number(options[tag])}`),
  ].join(', ') || 'normal';
  const style: CSSProperties = {
    fontVariationSettings: variations, fontFeatureSettings: features, fontOpticalSizing: auto ? 'auto' : 'none',
  };
  const css = [
    'font-family: "One UI Sans Flex", sans-serif;',
    `font-variation-settings: ${variations};`,
    `font-optical-sizing: ${style.fontOpticalSizing};`,
    `font-feature-settings: ${features};`,
  ].join('\n');

  useEffect(() => {
    document.fonts.load('400 18px "One UI Sans Flex"').then(
      faces => setUnavailable(!faces.length), () => setUnavailable(true),
    );
  }, []);

  useEffect(() => {
    if (!playing) return;
    const timer = window.setInterval(() => {
      setValues(current => {
        const active = presets.findIndex(p => p.settings === current);
        return presets[(active + 1) % presets.length].settings;
      });
    }, 2600);
    const pause = () => { if (document.hidden) setPlaying(false); };
    document.addEventListener('visibilitychange', pause);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', pause);
    };
  }, [playing]);

  function apply(next: Settings, automatic = false) {
    setPlaying(false);
    setCopy(null);
    setPreview(null);
    setAuto(automatic);
    setValues(next);
  }

  function edit(key: 'large' | 'small', text: string) {
    setSamples(samples.map((item, i) => i === index ? { ...item, [key]: text } : item));
  }

  if (unavailable) return <p role="status">One UI Sans Flex couldn’t load. Reload to try again.</p>;
  return <div className="font-playground" role="group" aria-label="One UI Sans Flex" data-playing={playing || undefined}>
    <div className="playground-demo-row font-tools">
      <Spinner label="Specimen" value={String(index)} onChange={value => setIndex(Number(value))}
        options={[...samples.map(sample => sample.name), 'Interface'].map((label, i) => ({ label, value: String(i) }))} />
      <Button emphasis="low" size="compact" aria-pressed={playing} onClick={() => {
        if (!playing) {
          apply(values === presets[0].settings ? presets[1].settings : presets[0].settings);
        }
        setPlaying(!playing);
      }}>{playing ? 'Pause' : 'Play presets'}</Button>
    </div>
    {sample ? <div className="font-samples" style={style}>
      <textarea aria-label="Sample text" placeholder="Type a sample" spellCheck={false}
        value={sample.large} onChange={e => edit('large', e.target.value)} />
      <textarea aria-label="Small text sample" placeholder="Type a smaller sample" spellCheck={false}
        value={sample.small} onChange={e => edit('small', e.target.value)} />
    </div> : <div className="font-interface" style={style}>
      <div className="font-clock">09:41</div>
      <div className="font-notification">Calendar<small>Design review at 10:00</small></div>
      <div className="font-settings">Settings</div>
      <div>Connected devices<small>Bluetooth, Smart View and Quick Share</small></div>
      <div>Notifications<small>App alerts and reminders</small></div>
    </div>}
    <details className="font-options">
      <summary>OpenType features</summary>
      <div className="font-figure-options">
        <div>Spacing<Spinner narrow label="Spacing" value={spacing} onChange={value => { setSpacing(value); setCopy(null); }}
          options={[{ value: '', label: 'Default' }, { value: 'tnum', label: 'Tabular' }, { value: 'pnum', label: 'Proportional' }]} /></div>
        <div>Figures<Spinner narrow label="Figures" value={figures} onChange={value => { setFigures(value); setCopy(null); }}
          options={[{ value: '', label: 'Default' }, { value: 'lnum', label: 'Lining' }, { value: 'onum', label: 'Old-style' }]} /></div>
      </div>
      <div className="font-presets">
        {toggles.map(([tag, label]) => <Chip key={tag} aria-pressed={options[tag]} onClick={() => {
          setOptions({ ...options, [tag]: !options[tag] });
          setCopy(null);
        }}>{label}</Chip>)}
      </div>
    </details>
    <div className="font-presets" role="group" aria-label="Font presets">
      {presets.map(({ name, settings }) => <Chip key={name}
        aria-pressed={!auto && axes.every(([tag]) => shown[tag] === settings[tag])}
        onClick={() => apply(settings)}>{name}</Chip>)}
    </div>
    <div className="font-axes">
      {axes.map(([tag, label, min, max, step]) => (
        <SeekBar key={tag} label={label} min={min} max={max} step={step} value={values[tag]}
          format={n => auto && tag === 'opsz' ? 'Auto' : String(Number(n.toFixed(tag === 'ital' ? 2 : tag === 'GRAD' ? 1 : 0)))}
          onPreview={n => {
            setPlaying(false);
            if (tag === 'opsz') setAuto(false);
            setCopy(null);
            setPreview(n === null ? null : { ...values, [tag]: n });
          }}
          onChange={n => apply({ ...values, [tag]: Number(n.toFixed(2)) }, auto && tag !== 'opsz')} />
      ))}
    </div>
    <label className="font-auto"><CompoundInput type="checkbox" checked={auto}
      onChange={e => apply(values, e.target.checked)} /> Automatic optical size</label>
    <div className="playground-demo-row">
      <Button emphasis="low" onClick={() => apply(defaults)}>Reset axes</Button>
      <Button emphasis="medium" onClick={async () => {
        setPlaying(false);
        try {
          await navigator.clipboard.writeText(css);
          setCopy('copied');
        } catch {
          setCopy('manual');
        }
      }}>{copy === 'copied' ? 'Copied' : 'Copy CSS'}</Button>
    </div>
    {copy === 'manual' && <code className="font-css">{css}</code>}
  </div>;
}
