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
