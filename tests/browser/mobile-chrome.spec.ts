import { test, expect } from '@playwright/test';

for (const width of [320, 390, 475, 600, 699]) {
  test(`blog search matches the tabs and post search spans the mobile gutters at ${width}px`, async ({ page, context, baseURL }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await context.addCookies([
      { name: 'ff-sesl-redesign-enabled', value: 'true', url: baseURL! },
      { name: 'ff-in-post-search-bar-enabled', value: 'true', url: baseURL! },
      { name: 'ff-blog-enabled', value: 'true', url: baseURL! },
    ]);
    await page.goto('/');
    await expect(page.locator('html')).toHaveAttribute('data-sesl-redesign');
    const row = page.locator('.mobile-nav-bar');
    const expected = Math.min(width - 32, 304);
    const withFab = Math.min(width - 32, 304 + 5 + 56);
    await expect.poll(async () => (await row.boundingBox())!.width).toBeCloseTo(expected, 0);
    await expect.poll(async () => (await row.boundingBox())!.x).toBeCloseTo((width - expected) / 2, 0);

    await page.goto('/blog');
    const fab = page.getByRole('button', { name: 'Search', exact: true });
    await expect(fab).toBeVisible();
    await expect.poll(async () => (await row.boundingBox())!.width).toBeCloseTo(withFab, 0);
    const tabs = (await page.locator('.mobile-nav-tabs').boundingBox())!;
    const button = (await fab.boundingBox())!;
    expect(tabs.width).toBeCloseTo(withFab - 61, 0);
    expect(tabs.x).toBeCloseTo((width - withFab) / 2, 0);
    expect(button.x - tabs.x - tabs.width).toBeCloseTo(5, 0);
    expect(button.width).toBeCloseTo(56, 0);
    await expect(page.locator('#main-content .floating-search-anchor')).toHaveAttribute('data-fab-state', 'closed');
    await fab.click();
    await expect(page.getByRole('textbox', { name: 'Search blog', exact: true })).toBeFocused();
    const plate = page.locator('#main-content .floating-search-bar');
    await expect.poll(async () => (await plate.boundingBox())!.width).toBeCloseTo(expected, 0);
    await expect.poll(async () => (await page.locator('.mobile-nav-tabs').boundingBox())!.width).toBeCloseTo(expected, 0);
    expect((await plate.boundingBox())!.x).toBeCloseTo((width - expected) / 2, 0);
    await expect(page.locator('.progressive-blur-overlay--bottom')).toHaveCSS('display', 'none');

    await page.goto('/blog/oneui-design-kit');
    // WebKit can still have a hidden copy of the streamed article during hydration.
    const search = page.locator('.post-search-anchor[data-fab-handoff]');
    await expect(search).toHaveAttribute('data-fab-handoff', 'closed');
    const postFab = page.locator('.mobile-nav-bar[data-fab-only] .mobile-search-fab');
    await expect(postFab).toBeVisible();
    await expect.poll(async () => (await postFab.boundingBox())!.x).toBeCloseTo(width - 16 - 56, 0);
    await postFab.click();
    await expect(page.getByRole('combobox', { name: 'Search in post', exact: true })).toBeFocused();
    const postPlate = search.locator('.post-search-bar');
    await expect.poll(async () => (await postPlate.boundingBox())!.width).toBeCloseTo(width - 32, 0);
    expect((await postPlate.boundingBox())!.x).toBeCloseTo(16, 0);
    await page.keyboard.press('Escape');
    await expect(search).toHaveAttribute('data-fab-handoff', 'closed');
    await expect(postFab).toHaveAttribute('data-state', 'shown');
    expect((await postFab.boundingBox())!.x).toBeCloseTo(width - 16 - 56, 0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await expect(page.locator('.progressive-blur-overlay--bottom')).toHaveCSS('display', 'none');
  });
}

for (const redesign of [false, true]) {
  test(`mobile hides the bottom fade but retains the top fade with redesign ${redesign}`, async ({ page, context, baseURL }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await context.addCookies([
      { name: 'ff-sesl-redesign-enabled', value: String(redesign), url: baseURL! },
      { name: 'ff-blog-enabled', value: 'true', url: baseURL! },
    ]);
    await page.goto('/blog/oneui-design-kit');
    await page.evaluate(() => window.scrollTo(0, 500));
    await expect(page.locator('.progressive-blur-overlay--bottom')).toHaveCSS('display', 'none');
    await expect(page.locator('.progressive-blur-overlay--top')).toHaveCSS('opacity', '1');
    await expect(page.locator('.progressive-blur-overlay--top .progressive-blur-gradient')).not.toHaveCSS('background-image', 'none');
    expect(await page.locator('html').evaluate(el => getComputedStyle(el).getPropertyValue('--edge-fade-strength').trim())).toBe('1');
  });
}

test.describe('Samsung Internet compatibility', () => {
  test.use({ userAgent: 'Mozilla/5.0 (Linux; Android 17; SM-F971B) AppleWebKit/537.36 (KHTML, like Gecko) SamsungBrowser/29.0 Chrome/136.0.0.0 Mobile Safari/537.36' });
  test('uses a softer top fade while preserving its gradient', async ({ page, context, baseURL }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await context.addCookies([{ name: 'ff-sesl-redesign-enabled', value: 'true', url: baseURL! }]);
    await page.goto('/settings');
    await expect(page.locator('html')).toHaveAttribute('data-browser', 'samsung');
    expect(await page.locator('html').evaluate(el => getComputedStyle(el).getPropertyValue('--edge-fade-strength').trim())).toBe('.55');
    await expect(page.locator('.progressive-blur-overlay--top .progressive-blur-gradient')).not.toHaveCSS('background-image', 'none');
  });
});
