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
