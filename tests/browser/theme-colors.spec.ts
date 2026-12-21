import { expect, test } from '@playwright/test';
import {
  ACCENT_COLORS, ACCENT_DARK_BACKGROUNDS, ACCENT_DARK_CONTAINER_BACKGROUNDS,
  ACCENT_LIGHT_BACKGROUNDS, ACCENT_LIGHT_CONTAINER_BACKGROUNDS, type AccentColor,
} from '../../lib/themeColors';

function contrast(a: string, b: string) {
  function luminance(hex: string) {
    const digits = hex.length === 4 ? hex.slice(1).split('').map(c => c + c).join('') : hex.slice(1);
    const [r, g, blue] = [0, 2, 4].map(i => {
      const c = parseInt(digits.slice(i, i + 2), 16) / 255;
      return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * blue;
  }
  const pair = [luminance(a), luminance(b)];
  return (Math.max(...pair) + 0.05) / (Math.min(...pair) + 0.05);
}

test('saved Mint applies before hydration on a dark system', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.addInitScript(() => localStorage.setItem('accentColor', 'mint'));
  await page.route('**/_next/static/**/*.js*', route => route.abort());
  await page.goto('/settings', { waitUntil: 'domcontentloaded' });
  await expect(page.locator('html')).toHaveCSS('background-color', 'rgb(2, 7, 6)');
  await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute('content', ACCENT_DARK_BACKGROUNDS.mint);
});

for (const os of ['light', 'dark'] as const) {
  test(`Settings keeps accent roles and previews in sync on a ${os} OS`, async ({ page, context, baseURL }) => {
    await context.addCookies([{ name: 'ff-sesl-redesign-enabled', value: 'true', url: baseURL! }]);
    await page.emulateMedia({ colorScheme: os, reducedMotion: 'reduce' });
    await page.goto('/settings');
    const root = page.locator('html');
    for (const mode of ['dark', 'light'] as const) {
      await page.locator(`[data-theme-option="${mode}"]`).click();
      await expect(root).toHaveAttribute('data-theme', mode);
      for (const key of Object.keys(ACCENT_COLORS) as AccentColor[]) {
        const canvas = (mode === 'dark' ? ACCENT_DARK_BACKGROUNDS : ACCENT_LIGHT_BACKGROUNDS)[key];
        const panel = (mode === 'dark' ? ACCENT_DARK_CONTAINER_BACKGROUNDS : ACCENT_LIGHT_CONTAINER_BACKGROUNDS)[key];
        await page.locator(`.accent-color-selection label:has(input[value="${key}"])`).click();
        await expect(root).toHaveAttribute('data-accent', key);
        await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute('content', canvas);
        const preview = page.locator(`[data-theme-option="${mode}"] rect`);
        await expect(preview.nth(0)).toHaveAttribute('fill', canvas);
        await expect(preview.nth(1)).toHaveAttribute('fill', panel);
        const [background, surface, primary, fill, text, muted] = await root.evaluate(el => {
          const style = getComputedStyle(el);
          return ['--sesl-page-background', '--sesl-content-surface', '--sesl-sys-primary',
            '--sesl-sys-primary-high', '--sesl-sys-primary-bright', '--sesl-text4']
            .map(name => style.getPropertyValue(name).trim());
        });
        expect([background, surface, primary]).toEqual([canvas, panel, ACCENT_COLORS[key]]);
        expect(contrast(fill, '#fff')).toBeGreaterThanOrEqual(4.5);
        for (const ink of [text, muted]) {
          for (const bg of [canvas, panel]) {
            expect(contrast(ink, bg), `${key} ${mode} ${ink} on ${bg}`).toBeGreaterThanOrEqual(4.5);
          }
        }
      }
    }
    await page.locator('[data-theme-option="auto"]').click();
    await page.emulateMedia({ colorScheme: os === 'dark' ? 'light' : 'dark' });
    await expect(root).toHaveAttribute('data-theme', os === 'dark' ? 'light' : 'dark');
    await expect(root).toHaveAttribute('data-accent', 'mono');
  });
}

test('custom shades keep text and control contrast at both brightness extremes', async ({ page, context, baseURL }) => {
  await context.addCookies(['sesl-redesign', 'custom-accent-color'].map(flag => ({
    name: `ff-${flag}-enabled`, value: 'true', url: baseURL!,
  })));
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/settings');
  for (const hex of ['#ffffff', '#000000', '#00ff6e']) {
    await page.getByRole('button', { name: /^Custom color/ }).click();
    await page.getByRole('tab', { name: 'Hex code' }).click();
    await page.getByRole('textbox', { name: 'Hex color' }).fill(hex);
    await page.getByRole('button', { name: 'Apply' }).click();
    const root = page.locator('html');
    await expect(root).toHaveCSS('--accent', hex);
    for (const mode of ['dark', 'light']) {
      await page.locator(`[data-theme-option="${mode}"]`).click();
      await expect(root).toHaveAttribute('data-theme', mode);
      const [canvas, panel, primary, button, text] = await root.evaluate(el => {
        const css = getComputedStyle(el);
        return ['--sesl-page-background', '--sesl-content-surface', '--sesl-sys-primary',
          '--sesl-sys-primary-high', '--sesl-sys-primary-bright'].map(key => css.getPropertyValue(key).trim());
      });
      expect(contrast(button, '#fff')).toBeGreaterThanOrEqual(4.5);
      for (const background of [panel, canvas]) {
        expect(contrast(primary, background)).toBeGreaterThanOrEqual(3);
        expect(contrast(text, background)).toBeGreaterThanOrEqual(4.5);
      }
    }
  }
});

test('custom accent flag gates the picker and saved color independently of the preset swatches', async ({ page, context, baseURL }) => {
  await context.addCookies([
    { name: 'ff-sesl-redesign-enabled', value: 'true', url: baseURL! },
    { name: 'ff-custom-accent-color-enabled', value: 'false', url: baseURL! },
  ]);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/settings', { waitUntil: 'domcontentloaded' });
  await page.evaluate(() => localStorage.setItem('customAccent', '#246ace'));
  await page.reload({ waitUntil: 'domcontentloaded' });
  const picker = page.getByRole('button', { name: /^Custom color/ });
  await expect(page.locator('.accent-color-selection label')).toHaveCount(5);
  await expect(picker).toHaveCount(0);
  await expect(page.locator('html')).toHaveCSS('--accent', ACCENT_COLORS.blue);
  await page.goto('/playground', { waitUntil: 'domcontentloaded' });
  await expect(page.getByRole('button', { name: /^Blur effects/ })).toBeVisible();
  await expect(picker).toHaveCount(0);

  await page.goto('/settings/feature-flags', { waitUntil: 'domcontentloaded' });
  const toggle = page.getByRole('switch', { name: 'Custom Accent Color Enabled' });
  await expect(toggle).not.toBeChecked();
  await page.locator('label[for="flag-toggle-custom-accent-color-enabled"]:visible').click();
  await expect(toggle).toBeChecked();
  await page.goto('/settings', { waitUntil: 'domcontentloaded' });
  await expect(picker).toContainText('#246ACE');
  await expect(page.locator('html')).toHaveCSS('--accent', '#246ace');
  await page.goto('/playground', { waitUntil: 'domcontentloaded' });
  await expect(picker).toBeVisible();
});

test('custom accent flag is honored before hydration', async ({ page, context, baseURL }) => {
  await page.addInitScript(() => localStorage.setItem('customAccent', '#246ace'));
  await page.route('**/_next/static/**/*.js*', route => route.abort());
  for (const [sesl, custom] of [[true, false], [true, true], [false, true]]) {
    await context.addCookies([
      { name: 'ff-sesl-redesign-enabled', value: String(sesl), url: baseURL! },
      { name: 'ff-custom-accent-color-enabled', value: String(custom), url: baseURL! },
    ]);
    await page.goto('/settings', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('html')).toHaveCSS('--accent', sesl && custom ? '#246ace' : ACCENT_COLORS.blue);
  }
});
