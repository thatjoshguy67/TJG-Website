import { test, expect } from '@playwright/test';

import sharp from 'sharp';

test.beforeEach(async ({ context, baseURL }) => {
  await context.addCookies(['home-wallpaper-enabled', 'home-now-bar-enabled'].map(key =>
    ({ name: 'ff-' + key, value: 'true', url: baseURL! })));
});

for (const colorScheme of ['light', 'dark'] as const) {
  for (const reducedMotion of ['no-preference', 'reduce'] as const) {
    test(`home mesh paints in ${colorScheme} with motion ${reducedMotion}`, async ({ page }, testInfo) => {
      await page.emulateMedia({ colorScheme, reducedMotion });
      await page.goto('/');
      // Streaming may briefly include the hidden incoming tree alongside the fallback.
      await expect(page.locator('.hero-name')).toHaveCount(1);
      await expect(page.locator('.hero-name')).toBeVisible();
      await expect(page.locator('.hero-mesh')).toHaveCSS('opacity', '1');
      // Finish finite entrance animations; checking opacity alone misses a failed canvas paint.
      await page.evaluate(() => document.getAnimations().forEach(animation => {
        if (animation.effect?.getComputedTiming().iterations !== Infinity) animation.finish();
      }));
      await expect.poll(() => page.locator('.hero-mesh canvas').evaluate(canvas =>
        (canvas as HTMLCanvasElement).getContext('2d')!.getImageData(0, 0, 1, 1).data[3])).toBe(255);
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

test.describe('collapsible mobile toolbar', () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 476, height: 595 } });

  test('the Now Bar tracks the visible bottom while the intro stays still', async ({ page, context, baseURL }) => {
    await context.addCookies([{ name: 'ff-home-activity-enabled', value: 'true', url: baseURL! }]);
    await page.routeWebSocket(/lanyard/, () => {});
    await page.route('**/api/home-activity*', route => route.fulfill({
      json: route.request().url().includes('recent') ? null : [{ type: 0, name: 'Figma' }],
    }));
    await page.goto('/');
    const stack = page.locator('#hero-now-bar [data-stacked]');
    await expect(stack).toBeVisible();
    await stack.evaluate(el => el.getAnimations().forEach(animation => animation.finish()));
    const intro = page.locator('.hero-intro');
    const initialY = (await intro.boundingBox())!.y;
    for (const height of [595, 696, 595]) {
      await page.setViewportSize({ width: 476, height });
      await expect.poll(() => stack.evaluate(el =>
        Math.round(document.querySelector('.mobile-nav-tabs')!.getBoundingClientRect().top -
          el.getBoundingClientRect().bottom))).toBe(16);
      expect((await intro.boundingBox())!.y).toBeCloseTo(initialY, 0);
    }
  });
});

test.describe('Samsung Internet wallpaper', () => {
  test.use({ userAgent: 'Mozilla/5.0 (Linux; Android 17) SamsungBrowser/31.0 Mobile',
    viewport: { width: 476, height: 595 }, hasTouch: true, isMobile: true });

  test('the compensated start reveals the wallpaper without moving the hero', async ({ page }) => {
    await page.goto('/');
    const layer = page.locator('.hero-backdrop');
    await expect(layer).toBeVisible();
    const atStart = async () => {
      await expect.poll(() => page.evaluate(() => Math.round(window.scrollY))).toBe(48);
      await expect(page.locator('.top-app-bar')).toHaveAttribute('data-appbar-phase', 'expanded');
      const hero = (await page.locator('.hero-section').boundingBox())!;
      expect(Math.abs(hero.y + hero.height - 595)).toBeLessThan(1);
      await expect(page.locator('.mobile-nav-tabs')).toHaveAttribute('data-scroll-labels', 'shown');
      expect(await layer.evaluate(el => getComputedStyle(el, '::after').content)).toBe('none');
    };
    await atStart();
    const box = (await layer.boundingBox())!;
    expect(box.y).toBeLessThanOrEqual(-64);
    expect(box.y + box.height).toBeGreaterThanOrEqual(595 + 48);
    await page.evaluate(() => window.scrollTo({ top: 101, behavior: 'instant' }));
    const fade = page.locator('.progressive-blur-overlay--bottom');
    await expect(fade).toBeVisible();
    const strip = (await fade.boundingBox())!;
    expect(strip.y).toBeCloseTo(595 - 16 - 84, 0);
    expect(strip.y + strip.height).toBeCloseTo(box.y + box.height, 0);
    const copy = (await fade.locator('.home-edge').boundingBox())!;
    expect(copy.y).toBeCloseTo(box.y, 0);
    expect(copy.height).toBeCloseTo(box.height, 0);
    const top = page.locator('.progressive-blur-overlay--top');
    await expect(top).toBeVisible();
    const status = (await top.boundingBox())!;
    expect(status.y).toBeCloseTo(box.y, 0);
    expect(status.y + status.height).toBeCloseTo(48, 0);
    const sky = (await top.locator('.home-edge').boundingBox())!;
    expect(sky.y).toBeCloseTo(box.y, 0);
    expect(sky.height).toBeCloseTo(box.height, 0);
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
    await atStart();
    await page.reload();
    await atStart();
  });

  test('a direct About link keeps its own destination', async ({ page }) => {
    await page.goto('/#about');
    await expect(page.locator('#about')).toBeInViewport();
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(500);
  });
});

test.describe('iPhone wallpaper', () => {
  test.use({ userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 26_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148',
    viewport: { width: 393, height: 704 }, isMobile: true, hasTouch: true });

  test('the wallpaper covers both edges at rest and during toolbar changes', async ({ page }) => {
    await page.goto('/');
    const viewport = page.locator('meta[name=viewport]');
    await expect(viewport).toHaveCount(1);
    await expect(viewport).toHaveAttribute('content', /viewport-fit=cover/);
    const layer = page.locator('.hero-backdrop');
    await expect(layer).toBeVisible();
    await expect(layer).toHaveCSS('position', 'absolute');
    for (const height of [704, 852, 704]) {
      await page.setViewportSize({ width: 393, height });
      const box = (await layer.boundingBox())!;
      expect(box.y).toBeLessThanOrEqual(-64);
      expect(box.y + box.height).toBeGreaterThanOrEqual(height + 111);
      expect(box.x).toBeCloseTo(0, 0);
      expect(box.width).toBe(393);
      expect(await page.evaluate(() => window.scrollY)).toBe(0);
    }
    const initial = (await layer.boundingBox())!;
    await page.evaluate(() => window.scrollTo({ top: 130, behavior: 'instant' }));
    await expect.poll(async () => (await layer.boundingBox())!.y).toBeCloseTo(initial.y, 0);
    const bottom = page.locator('.progressive-blur-overlay--bottom');
    for (const height of [852, 704]) {
      await page.setViewportSize({ width: 393, height });
      await expect(bottom).toHaveCSS('position', 'absolute');
      const sky = (await layer.boundingBox())!;
      for (const side of ['top', 'bottom']) {
        const copy = page.locator('.progressive-blur-overlay--' + side + ' .home-edge');
        await expect.poll(async () => (await copy.boundingBox())!.y).toBeCloseTo(sky.y, 0);
        expect((await copy.boundingBox())!.height).toBe(sky.height);
      }
      const fade = (await bottom.boundingBox())!;
      expect(fade.y + fade.height).toBeGreaterThanOrEqual(height + 111);
    }
    await page.evaluate(() => window.scrollTo({ top: 1000, behavior: 'instant' }));
    await expect(bottom).toHaveCSS('position', 'fixed');
    await page.evaluate(() => window.scrollTo({ top: 130, behavior: 'instant' }));
    await expect(bottom).toHaveCSS('position', 'absolute');
  });
});
