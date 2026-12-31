import { test, expect } from '@playwright/test';

import sharp from 'sharp';

const darkSkyBlue = 0x5c; // #1e405c in home.css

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
        if (animation.timeline === document.timeline && animation.effect?.getComputedTiming().iterations !== Infinity) animation.finish();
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
      const state = await page.locator('.home-page').evaluate(el => ({
        mesh: getComputedStyle(document.querySelector('.hero-mesh')!).opacity,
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

  test('starts at the real document origin without compensating scroll', async ({ page }) => {
    await page.goto('/');
    const atStart = async () => {
      await expect(page.locator('.top-app-bar')).toHaveAttribute('data-appbar-phase', 'expanded');
      await expect(page.locator('.mobile-nav-tabs')).toHaveAttribute('data-scroll-labels', 'shown');
      expect(await page.evaluate(() => window.scrollY)).toBe(0);
      const hero = (await page.locator('.hero-section').boundingBox())!;
      expect(hero.y + hero.height).toBeCloseTo(595, 0);
      await expect(page.locator('.hero-backdrop')).toHaveCSS('opacity', '1');
    };
    await atStart();
    await page.evaluate(() => window.scrollTo({ top: 101, behavior: 'instant' }));
    await expect.poll(async () => (await page.locator('.hero-backdrop').boundingBox())!.y).toBe(-101);
    await expect(page.locator('.progressive-blur-overlay canvas')).toHaveCount(0);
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
      expect(box.y).toBe(0);
      expect(box.y + box.height).toBeGreaterThanOrEqual(height + 111);
      expect(box.x).toBeCloseTo(0, 0);
      expect(box.width).toBe(393);
      expect(await page.evaluate(() => window.scrollY)).toBe(0);
    }
    const canvas = layer.locator('canvas');
    const bottom = page.locator('.progressive-blur-overlay--bottom');
    await expect(page.locator('.hero-backdrop canvas, .progressive-blur-overlay canvas')).toHaveCount(1);
    await page.emulateMedia({ colorScheme: 'dark', reducedMotion: 'reduce' });
    await expect.poll(() => chromeBlue(page)).toBe(darkSkyBlue);
    await page.evaluate(() => window.scrollTo({ top: 170, behavior: 'instant' }));
    for (const height of [852, 704]) {
      await page.setViewportSize({ width: 393, height });
      await expect(bottom).toBeHidden();
      await expect.poll(async () => {
        const sky = (await canvas.boundingBox())!;
        return sky.y + sky.height;
      }).toBeGreaterThan(height + 112);
      expect((await canvas.boundingBox())!.y).toBe(-170);
      // Check painted pixels too. A correct bounding box can hide a blank strip.
      const strip = await page.screenshot({ scale: 'css', clip: { x: 5, y: height - 140, width: 4, height: 140 } });
      const pixels = await sharp(strip).removeAlpha().raw().toBuffer();
      for (let i = 2; i < pixels.length; i += 3) expect(pixels[i]).toBeGreaterThan(15);
      expect(await canvas.evaluate(el => {
        const c = el as HTMLCanvasElement;
        const pixels = c.getContext('2d')!.getImageData(0, 0, 1, c.height).data;
        return pixels.every((value, i) => i % 4 !== 3 || value === 255);
      })).toBe(true);
    }
    await page.evaluate(() => window.scrollTo({ top: 1000, behavior: 'instant' }));
    await expect(layer).toHaveCSS('opacity', '0');
    await page.evaluate(() => window.scrollTo({ top: 130, behavior: 'instant' }));
    await expect(bottom).toBeHidden();
  });
});

test('the desktop sky blends from the toolbar without a dark band', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.emulateMedia({ colorScheme: 'dark', reducedMotion: 'reduce' });
  await page.goto('/');
  await expect(page.locator('.hero-backdrop')).toHaveCSS('opacity', '1');
  const strip = await page.screenshot({ scale: 'css', clip: { x: 720, y: 0, width: 1, height: 96 } });
  const pixels = await sharp(strip).removeAlpha().raw().toBuffer();
  const blue = [...pixels].filter((_, i) => i % 3 === 2);
  expect(blue[0]).toBe(darkSkyBlue);
  expect(Math.min(...blue)).toBeGreaterThanOrEqual(Math.min(blue[0], blue[95]) - 5);
});

async function chromeBlue(page: import('@playwright/test').Page) {
  return page.evaluate(() => {
    const ctx = document.createElement('canvas').getContext('2d')!;
    const colour = getComputedStyle(document.documentElement).backgroundColor;
    if (colour !== getComputedStyle(document.body).backgroundColor) return -1;
    ctx.fillStyle = colour;
    ctx.fillRect(0, 0, 1, 1);
    return ctx.getImageData(0, 0, 1, 1).data[2];
  });
}

test('Safari chrome follows the wallpaper through scroll and card expansion', async ({ page, context, baseURL }) => {
  await page.emulateMedia({ colorScheme: 'dark', reducedMotion: 'reduce' });
  await context.addCookies([{ name: 'ff-home-activity-enabled', value: 'true', url: baseURL! }]);
  await page.routeWebSocket(/lanyard/, () => {});
  await page.route('**/api/home-activity*', route => route.fulfill({
    json: route.request().url().includes('recent') ? null : [{ type: 0, name: 'Figma' }],
  }));
  await page.goto('/');
  const card = page.locator('#hero-now-bar button[aria-hidden=false]');
  await expect(card).toContainText('Figma');
  await card.click();
  const dialog = page.locator('#hero-now-bar dialog:modal');
  await expect(dialog).toBeVisible();
  await expect.poll(() => chromeBlue(page)).toBe(Math.round(darkSkyBlue * .66 + 24 * .34));
  for (const edge of ['top', 'bottom']) {
    expect(await dialog.evaluate((el, side) =>
      parseFloat(getComputedStyle(el, '::backdrop').getPropertyValue(side)), edge)).toBeLessThanOrEqual(-160);
  }
  await page.mouse.click(8, 100);
  await expect(dialog).toHaveCount(0);
  const height = await page.locator('.hero-section').evaluate(el => el.clientHeight);
  for (const fraction of [0, .25, .5, .75, 1, .5, 0]) {
    await page.evaluate(top => scrollTo({ top, behavior: 'instant' }), height * .85 * fraction);
    const expected = darkSkyBlue * (1 - fraction * fraction * (3 - 2 * fraction));
    await expect.poll(async () => Math.abs(await chromeBlue(page) - expected)).toBeLessThan(2);
  }
});
