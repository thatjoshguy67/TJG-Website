export type HSV = { hue: number; saturation: number; brightness: number };

/** Use degrees and percentages. Retain the cursor's hue on the white edge. */
export function fromHex(hex: string, previousHue = 0): HSV {
  const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
  const max = Math.max(r, g, b);
  const delta = max - Math.min(r, g, b);
  const sector = max === r ? g - b : max === g ? b - r : r - g;
  const offset = max === r ? 0 : max === g ? 2 : 4;
  return {
    hue: delta ? ((sector / delta + offset) * 60 + 360) % 360 : previousHue,
    saturation: max ? delta / max * 100 : 0,
    brightness: max / 255 * 100,
  };
}

export function toHex({ hue, saturation, brightness }: HSV) {
  return '#' + [5, 3, 1].map(offset => {
    const k = (offset + hue / 60) % 6;
    const channel = 1 - saturation / 100 * Math.max(0, Math.min(k, 4 - k, 1));
    return Math.round(255 * brightness / 100 * channel).toString(16).padStart(2, '0');
  }).join('');
}
