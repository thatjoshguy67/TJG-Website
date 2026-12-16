'use client';

import { useEffect, useState } from 'react';
import { Button, Chip } from '../components/ui/Button';
import { SeekBar } from '../components/ui/SeekBar';

// One UI Sans Flex fvar coordinates. Optical size is independent of the
// enlarged sample so small text settings can be inspected at the same size.
const defaults = { wght: 400, wdth: 100, GRAD: 0, ROND: 0, opsz: 18, ital: 0 };
type Settings = typeof defaults;
type Axis = keyof Settings;
const axes: [Axis, string, number, number, number][] = [
  ['wght', 'Weight', 100, 900, 1],
  ['wdth', 'Width', 80, 125, 1],
  ['GRAD', 'Grade', -75, 75, 1],
  ['ital', 'Italic', 0, 1, 0.01],
  ['ROND', 'Roundness', 0, 100, 1],
  ['opsz', 'Optical size', 8, 144, 1],
];

const presets = [
  // Match the optical spacing specimen in OneUISansFlex (fa71bf0).
  { name: 'Thin 9', settings: { wght: 100, wdth: 125, GRAD: -75, ital: 1, ROND: 100, opsz: 144 } },
  { name: 'Wide rounded italic', settings: { wght: 900, wdth: 125, GRAD: 75, ital: 1, ROND: 100, opsz: 18 } },
  { name: 'Narrow rounded italic', settings: { wght: 900, wdth: 80, GRAD: 75, ital: 1, ROND: 100, opsz: 8 } },
  { name: 'Page title', settings: { ...defaults, wght: 600, wdth: 105, opsz: 34 } },
  { name: 'List press', settings: { ...defaults, GRAD: -20, opsz: 17 } },
  { name: 'Mobile tab', settings: { ...defaults, wght: 600, opsz: 10 } },
];

export default function FontPlayground() {
  const [values, setValues] = useState(defaults);
  const [preview, setPreview] = useState<Settings | null>(null);
  const [unavailable, setUnavailable] = useState(false);
  const [copy, setCopy] = useState<'copied' | 'manual' | null>(null);
  const shown = preview ?? values;
  const variations = axes.map(([tag]) => `"${tag}" ${shown[tag]}`).join(', ');
  const css = `font-variation-settings: ${variations};`;

  useEffect(() => {
    document.fonts.load('400 18px "One UI Sans Flex"').then(
      faces => setUnavailable(!faces.length), () => setUnavailable(true),
    );
  }, []);

  function apply(next: Settings) {
    setCopy(null);
    setPreview(null);
    setValues(next);
  }

  if (unavailable) return <p role="status">One UI Sans Flex couldn’t load. Reload to try again.</p>;
  return <div className="font-playground" role="group" aria-label="One UI Sans Flex">
    <div className="font-samples" style={{ fontVariationSettings: variations }}>
      <textarea aria-label="Sample text" placeholder="Type a sample" spellCheck={false}
        defaultValue="Open a new window ·" />
      <textarea aria-label="Small text sample" placeholder="Type a smaller sample" spellCheck={false}
        defaultValue="office · 29.90 · Ångström · Việt ngữ · “quoted”" />
    </div>
    <div className="font-presets" role="group" aria-label="Font presets">
      {presets.map(({ name, settings }) => <Chip key={name}
        aria-pressed={axes.every(([tag]) => shown[tag] === settings[tag])}
        onClick={() => apply(settings)}>{name}</Chip>)}
    </div>
    <div className="font-axes">
      {axes.map(([tag, label, min, max, step]) => (
        <SeekBar key={tag} label={label} min={min} max={max} step={step} value={values[tag]}
          format={n => String(Number(n.toFixed(tag === 'ital' ? 2 : 0)))}
          onPreview={n => setPreview(n === null ? null : { ...values, [tag]: n })}
          onChange={n => apply({ ...values, [tag]: Number(n.toFixed(2)) })} />
      ))}
    </div>
    <div className="playground-demo-row">
      <Button emphasis="low" onClick={() => apply(defaults)}>Reset axes</Button>
      <Button emphasis="medium" onClick={async () => {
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
