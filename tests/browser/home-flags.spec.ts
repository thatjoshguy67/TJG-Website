import { expect, test } from '@playwright/test';

test('wallpaper and Now Bar can be toggled independently of Activity', async ({ page, context, baseURL }) => {
  await page.routeWebSocket(/lanyard/, () => {});
  await page.route('**/api/home-activity*', route => route.fulfill({
    json: route.request().url().includes('recent') ? null : [{ type: 0, name: 'Figma' }],
  }));
  for (const enabled of [false, true]) {
    await context.addCookies(['activity', 'wallpaper', 'now-bar', 'debug-menu'].map(key => ({
      name: 'ff-home-' + key + '-enabled', url: baseURL!,
      value: String(key === 'debug-menu' ? false : key === 'now-bar' ? enabled : !enabled),
    })));
    await page.goto('/?nowbar=all');
    await expect(page.locator(enabled ? '#hero-now-bar' : '[aria-label="Discord activity"]')).toContainText('Figma');
    await expect(page.locator('.hero-backdrop')).toHaveCount(enabled ? 0 : 1);
    await expect(page.locator('.hero-mesh-layer')).toHaveCount(enabled ? 6 : 0);
    await expect(page.locator(enabled ? '[aria-label="Discord activity"]' : '#hero-now-bar [data-stacked]')).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Home debug' })).toHaveCount(0);
  }
});

test('localhost debug menu opens samples, switches cards and returns to live', async ({ page, context, baseURL }) => {
  test.skip(!process.env.PLAYWRIGHT_BASE_URL, 'Requires the local development server');
  await context.addCookies(['now-bar', 'debug-menu', 'wallpaper'].map(key =>
    ({ name: 'ff-home-' + key + '-enabled', value: 'true', url: baseURL! })));
  await page.goto('/');
  const menu = page.locator('.top-app-bar').getByRole('button', { name: 'Home debug' });
  await menu.click();
  await page.getByRole('menuitemradio', { name: 'Dark', exact: true }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await expect(page.getByRole('menuitemradio', { name: 'Dark', exact: true })).toBeChecked();
  await page.getByText('Show sample cards', { exact: true }).click();
  await expect(page).toHaveURL(/nowbar=all/);
  await expect(page.locator('#hero-now-bar select')).toHaveCount(0);
  await menu.click();
  await expect(page.getByRole('menuitemradio', { name: 'Dark', exact: true })).toBeChecked();
  await page.getByRole('menuitemradio', { name: 'Light', exact: true }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.getByRole('menuitemradio', { name: 'Use system setting' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await page.getByRole('menuitemradio', { name: /Figma/ }).click();
  await expect(page.locator('#hero-now-bar [data-rear=false]')).toContainText('Figma');
  await menu.click();
  await page.getByText('Return to live activity').click();
  await expect(page).toHaveURL('/');
});
