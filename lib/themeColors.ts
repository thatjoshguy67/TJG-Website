export type AccentColor = 'blue' | 'coral' | 'mint' | 'lilac' | 'mono';

export const ACCENT_COLORS: Record<AccentColor, string> = {
  blue: '#387aff',
  coral: '#ff6b6b',
  mint: '#4ecdc4',
  lilac: '#a78bfa',
  mono: '#808080',
};

// Keep tinted canvases close to black and panels close to SESL surface luminance.
export const ACCENT_DARK_BACKGROUNDS: Record<AccentColor, string> = {
  blue: '#000',
  coral: '#080304',
  mint: '#020706',
  lilac: '#060309',
  mono: '#000',
};

export const ACCENT_DARK_CONTAINER_BACKGROUNDS: Record<AccentColor, string> = {
  blue: '#17171a',
  coral: '#1b1416',
  mint: '#111b1a',
  lilac: '#18141e',
  mono: '#17171a',
};

export const ACCENT_LIGHT_BACKGROUNDS: Record<AccentColor, string> = {
  blue: '#f1f1f3',
  coral: '#F2E5E6',
  mint: '#D0EAEA',
  lilac: '#EAE5F2',
  mono: '#f1f1f3',
};

export const ACCENT_LIGHT_CONTAINER_BACKGROUNDS: Record<AccentColor, string> = {
  blue: '#fff',
  coral: '#FFFAFA',
  mint: '#EBFFFD',
  lilac: '#FCF8FF',
  mono: '#fff',
};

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
