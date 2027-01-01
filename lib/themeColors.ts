import { themeColors } from '@thatjoshguy/oneui/colors';

export type AccentColor = keyof typeof themeColors;

// The site boot script consumes role maps before React hydrates.
function palette(role: keyof typeof themeColors[AccentColor]) {
  return Object.fromEntries(Object.entries(themeColors).map(([name, colors]) =>
    [name, colors[role]])) as Record<AccentColor, string>;
}

export const ACCENT_COLORS = palette('accent');
export const ACCENT_DARK_BACKGROUNDS = palette('dark');
export const ACCENT_DARK_CONTAINER_BACKGROUNDS = palette('darkSurface');
export const ACCENT_LIGHT_BACKGROUNDS = palette('light');
export const ACCENT_LIGHT_CONTAINER_BACKGROUNDS = palette('lightSurface');

export const LEGACY_ACCENTS: Record<string, AccentColor> = {
  red: 'coral',
  green: 'mint',
  orange: 'coral',
  magenta: 'lilac',
};

export function isAccentHex(value: string | null): value is string {
  return value !== null && /^#[0-9a-f]{6}$/i.test(value);
}

// Preserve the chosen swatch, but keep white button labels and link text legible.
export function accentRoles(hex: string) {
  const channels = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
  function adjust(min: number, max: number) {
    let toward = 0;
    for (let i = 0; i <= 100; i++) {
      const rgb = channels.map(c => Math.round(c + (toward - c) * i / 100));
      const [r, g, b] = rgb.map(c => c <= 10 ? c / 3294.6 : ((c / 255 + .055) / 1.055) ** 2.4);
      const luminance = .2126 * r + .7152 * g + .0722 * b;
      if (i === 0 && luminance < min) toward = 255;
      if (luminance >= min && luminance <= max) {
        return '#' + rgb.map(c => c.toString(16).padStart(2, '0')).join('');
      }
    }
    return hex;
  }
  return {
    primary: adjust(.14, .25), control: adjust(.14, .17),
    light: adjust(0, .12), dark: adjust(.36, 1),
  };
}
