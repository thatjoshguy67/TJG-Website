// Combine nearby hues across bucket boundaries. Low-chroma covers retain their
// original tint instead of amplifying compression noise into a saturated accent.
export function artworkPalette(pixels: Uint8ClampedArray) {
  const weights = new Float64Array(36);
  const chromas = new Float64Array(36);
  let visible = 0;
  for (let i = 0; i < pixels.length; i += 4) {
    if (pixels[i + 3] < 128) continue;
    visible++;
    const r = pixels[i], g = pixels[i + 1], b = pixels[i + 2];
    const chroma = Math.max(r, g, b) - Math.min(r, g, b);
    if (chroma < 6) continue;
    const angle = Math.atan2(Math.sqrt(3) * (g - b), 2 * r - g - b);
    const index = Math.round(angle * 18 / Math.PI) + 36;
    for (let d = -2; d <= 2; d++) {
      const bucket = (index + d) % 36;
      const weight = (3 - Math.abs(d)) * chroma ** 1.5;
      weights[bucket] += weight;
      chromas[bucket] += weight * chroma;
    }
  }
  const peak = Math.max(...weights);
  if (!peak) return { hue: 0, saturation: 0 };
  const best = weights.indexOf(peak);
  const strength = Math.min(1, peak / (visible * 45));
  return { hue: best * 10, saturation: Math.round(Math.min(92, chromas[best] / peak * 0.9) * strength) };
}
