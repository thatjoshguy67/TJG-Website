import { fromHex, toHex } from '../lib/colorSpectrum';

test('RGB editing survives a round trip through the spectrum', () => {
  for (const color of ['#000000', '#ffffff', '#888888', '#ff0000', '#00ff00', '#0000ff', '#387aff', '#ab3401', '#e50fb1']) {
    expect(toHex(fromHex(color))).toBe(color);
  }
  expect(fromHex('#ffffff', 214).hue).toBe(214);
  expect(toHex({ hue: 360, saturation: 100, brightness: 100 })).toBe('#ff0000');
});
