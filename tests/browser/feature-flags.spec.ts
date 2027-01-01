import { test, expect } from '@playwright/test';

test('flag overrides persist, affect the home page, and reset to the baseline', async ({ page, context, baseURL }) => {
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto('/settings/feature-flags');
  const toggle = page.getByRole('switch', { name: 'Misc Section Enabled', exact: true });
  await expect(toggle).toBeVisible();
  const baseline = await toggle.isChecked();
  await page.locator('label[for="flag-toggle-misc-section-enabled"]:visible').click();
  await expect(toggle).toBeChecked({ checked: !baseline });
  expect((await context.cookies()).find(cookie => cookie.name === 'ff-misc-section-enabled')?.value).toBe(String(!baseline));
  await page.reload();
  await expect(toggle).toBeChecked({ checked: !baseline });
  // The activity profile replaces the static facts when enabled.
  await context.addCookies([{ name: 'ff-home-activity-enabled', value: 'false', url: baseURL! }]);
  await page.goto('/');
  await expect(page.locator('.home-facts-list:visible')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Misc', exact: true })).toHaveCount(baseline ? 0 : 1);
  await page.goto('/settings/feature-flags');
  await page.getByRole('button', { name: 'Reset all overrides' }).click();
  await expect(toggle).toBeChecked({ checked: baseline });
  expect((await context.cookies()).some(cookie => cookie.name === 'ff-misc-section-enabled')).toBe(false);
  await expect(page.locator('#flag-string-blog-content-source')).toHaveCount(0);
  const edition = page.getByRole('button', { name: /^Blog content/ });
  await expect(edition).toContainText('Default');
  await edition.click();
  await page.getByRole('menuitemradio', { name: 'College' }).click();
  await expect.poll(async () => (await context.cookies()).find(cookie => cookie.name === 'ff-blog-content-edition')?.value).toBe('college');
  await page.reload();
  await expect(edition).toContainText('College');
  await page.getByRole('button', { name: 'Reset all overrides' }).click();
  await expect(edition).toContainText('Default');
  expect(errors).toEqual([]);
});
