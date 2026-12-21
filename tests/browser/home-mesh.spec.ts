import { test, expect } from '@playwright/test';
import sharp from 'sharp';

for (const colorScheme of ['light', 'dark'] as const) {
  for (const reducedMotion of ['no-preference', 'reduce'] as const) {
    test(`home mesh paints in ${colorScheme} with motion ${reducedMotion}`, async ({ page }, testInfo) => {
      await page.emulateMedia({ colorScheme, reducedMotion });
      await page.goto('/');
      // Streaming may briefly include the hidden incoming tree alongside the fallback.
      await expect(page.locator('.hero-name')).toHaveCount(1);
      await expect(page.locator('.hero-name')).toBeVisible();
      await expect(page.locator('.hero-mesh')).toHaveCSS('opacity', '1');
      // Finish finite entrance animations; checking opacity alone misses a failed SVG paint.
      await page.evaluate(() => document.getAnimations().forEach(animation => {
        if (animation.effect?.getComputedTiming().iterations !== Infinity) animation.finish();
      }));
      await page.locator('.hero-mesh img').evaluateAll(images => Promise.all(images.map(image => (image as HTMLImageElement).decode())));
      const screenshot = await page.screenshot({ clip: { x: 24, y: 170, width: 342, height: 140 } });
      await testInfo.attach('home-gradient', { body: screenshot, contentType: 'image/png' });
      const { data, info } = await sharp(screenshot).removeAlpha().raw().toBuffer({ resolveWithObject: true });
      let colored = 0;
      for (let i = 0; i < data.length; i += info.channels) {
        if (data[i + 2] - data[i] > 10 || data[i + 1] - data[i] > 10) colored++;
      }
      const state = await page.locator('.hero-section').evaluate(el => ({
        mesh: getComputedStyle(el.querySelector('.hero-mesh')!).opacity,
        reveal: getComputedStyle(el, '::after').backgroundImage,
        radius: getComputedStyle(el, '::after').getPropertyValue('--hero-reveal-inner'),
        layers: [...el.querySelectorAll('.hero-mesh-layer')].map(layer => ({ display: getComputedStyle(layer).display, src: layer.getAttribute('src')?.slice(0, 30) })),
      }));
      expect(colored / (info.width * info.height), JSON.stringify(state)).toBeGreaterThan(.1);
    });
  }
}

test('dark mobile tabs have a continuous backdrop after resize and scroll', async ({ page, context, baseURL }) => {
  await context.addCookies([{ name: 'ff-sesl-redesign-enabled', value: 'true', url: baseURL! }]);
  await page.emulateMedia({ colorScheme: 'dark', reducedMotion: 'reduce' });
  await page.setViewportSize({ width: 536, height: 1038 });
  await page.goto('/');
  await expect(page.locator('.hero-mesh')).toHaveCSS('opacity', '1');
  await page.evaluate(() => window.scrollTo({ top: 200, behavior: 'instant' }));
  await page.setViewportSize({ width: 539, height: 1038 });
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
  const tabs = page.locator('.mobile-nav-tabs');
  await expect(tabs).toHaveCSS('backdrop-filter', /blur\(/);
  await expect(tabs).toHaveCSS('height', '56px');
  const box = (await tabs.boundingBox())!;
  const screenshot = await page.screenshot({ scale: 'css' });
  const { data, info } = await sharp(screenshot).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  // Sample the gap between inactive tabs, away from the rim, labels and icons.
  const items = tabs.locator('.mobile-nav-tab');
  const last = (await items.last().boundingBox())!;
  const x = Math.round(last.x);
  let jump = 0;
  for (let y = Math.round(box.y) + 6; y < box.y + box.height - 6; y++) {
    const offset = (y * info.width + x) * info.channels;
    for (let c = 0; c < 3; c++) {
      jump = Math.max(jump, Math.abs(data[offset + c] - data[offset + c - info.width * info.channels]));
    }
  }
  expect(jump).toBeLessThan(6);
});
