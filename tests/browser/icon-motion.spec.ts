import { expect, test, type Locator } from '@playwright/test';

function activeMotions(icon: Locator) {
  return icon.evaluate(el => el.getAnimations({ subtree: true })
    .filter(animation => animation.id === 'icon-motion').length);
}

test.beforeEach(async ({ context, baseURL, page }) => {
  await context.addCookies(['blog', 'sesl-redesign'].map(flag => ({
    name: 'ff-' + flag + '-enabled', value: 'true', url: baseURL!,
  })));
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/contact');
});

test('desktop icon motion plays once per control entry and restores the artwork', async ({ page, isMobile }) => {
  test.skip(isMobile);
  const nav = page.locator('.desktop-nav');
  const drawer = nav.locator('[data-icon-motion="drawer"]');
  await expect(drawer).toBeVisible();
  const original = await drawer.evaluate(svg => svg.innerHTML);
  await nav.locator('.sidebar-toggle').hover({ position: { x: 6, y: 20 } });
  expect(await activeMotions(drawer)).toBe(3);
  await expect.poll(() => activeMotions(drawer)).toBe(0);
  expect(await drawer.evaluate(svg => svg.innerHTML)).toBe(original);
  await drawer.hover();
  expect(await activeMotions(drawer)).toBe(0);

  for (const kind of ['home', 'cart', 'book', 'contact', 'settings']) {
    const icon = nav.locator('[data-icon-motion="' + kind + '"]');
    await icon.hover();
    expect(await activeMotions(icon)).toBe(kind === 'contact' ? 2 : 1);
  }
  await drawer.hover();
  expect(await activeMotions(drawer)).toBe(3);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect.poll(() => activeMotions(drawer)).toBe(0);
  expect(await drawer.evaluate(svg => svg.innerHTML)).toBe(original);
});

test('touch runs the contact nod once and the email row still opens', async ({ page, isMobile }) => {
  test.skip(!isMobile);
  const contact = page.locator('.mobile-nav-tab[href="/contact"]');
  await contact.tap();
  expect(await activeMotions(contact)).toBe(2);
  await expect.poll(() => activeMotions(contact)).toBe(0);
  const email = page.getByRole('button', { name: /^Email/ });
  await email.tap();
  await expect(email).toHaveAttribute('aria-expanded', 'true');
  expect(await activeMotions(email)).toBe(1);
  await expect.poll(() => activeMotions(email)).toBe(0);
  await email.tap();
  expect(await activeMotions(email)).toBe(1);
});

test('reduced motion leaves the navigation and actions still', async ({ page, isMobile }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const target = isMobile ? page.locator('.mobile-nav-tab[href="/contact"]') : page.locator('.sidebar-toggle');
  if (isMobile) await target.tap();
  else await target.hover();
  expect(await activeMotions(target)).toBe(0);
});

test('an action animates independently and navigation still selects the destination', async ({ page, isMobile }) => {
  const email = page.getByRole('button', { name: /^Email/ });
  await email.click();
  const copy = page.getByRole('button', { name: 'Copy address', exact: true });
  await expect(copy).toBeVisible();
  if (isMobile) {
    await page.evaluate(() => Object.defineProperty(navigator, "clipboard", { value: { writeText: async () => {} } }));
    await copy.tap();
  } else {
    await copy.hover();
  }
  expect(await activeMotions(copy)).toBe(2);
  await expect.poll(() => activeMotions(copy)).toBe(0);
  await expect(copy.locator('path')).toHaveCount(1);
  const nav = page.locator(isMobile ? '.mobile-nav-bar' : '.desktop-nav');
  const home = nav.getByRole('link', { name: 'Home' });
  if (isMobile) await home.tap();
  else await home.click();
  await expect(page).toHaveURL('/');
  await expect(home).toHaveAttribute('aria-current', 'page');
});

test('keyboard focus animates the original layout without changing the tab order', async ({ page, context, baseURL, isMobile }) => {
  test.skip(isMobile);
  await context.addCookies([{ name: 'ff-sesl-redesign-enabled', value: 'false', url: baseURL! }]);
  await page.reload();
  await expect(page.locator('html')).not.toHaveAttribute('data-sesl-redesign');
  const home = page.locator('.desktop-nav a[href="/"]');
  await page.locator('.sidebar-toggle').focus();
  await page.keyboard.press('Tab');
  await expect(home).toBeFocused();
  expect(await activeMotions(home)).toBe(1);
  await expect.poll(() => activeMotions(home)).toBe(0);
});
