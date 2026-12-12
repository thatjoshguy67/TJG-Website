import { expect, test } from '@playwright/test';

for (const scheme of ['dark', 'light'] as const) {
  test(`desktop selection keeps one surface on hover in ${scheme} mode`, async ({ page, context, baseURL }) => {
    await context.addCookies(['sesl-redesign', 'blog', 'corner-smoothing'].map(flag => ({
      name: `ff-${flag}-enabled`, value: 'true', url: baseURL!,
    })));
    await page.setViewportSize({ width: 1360, height: 840 });
    await page.emulateMedia({ colorScheme: scheme });
    await page.goto('/blog');
    const rail = page.locator('.desktop-nav');
    const selected = rail.locator('a[aria-current="page"]');
    const shop = rail.locator('a[href="/shop"]');
    await expect(selected).toHaveAttribute('href', '/blog');
    await expect(rail.locator('.desktop-nav-indicator')).toHaveCount(0);
    for (const expanded of [false, true]) {
      if (expanded) await rail.getByRole('button', { name: 'Expand navigation' }).click();
      await page.mouse.move(800, 250);
      await expect(rail).not.toHaveClass(/desktop-nav--resizing/);
      // The lazy corner wrapper replaces the initial link during hydration.
      await expect(selected).toHaveAttribute('data-state', 'ready');
      await expect(selected).toHaveCSS('border-radius', '8px');
      const fill = await selected.evaluate(el => getComputedStyle(el).backgroundColor);
      expect(fill).not.toBe('rgba(0, 0, 0, 0)');
      await selected.hover();
      await expect(selected).toHaveCSS('background-color', fill);
      await expect(selected).toHaveCSS('transform', 'none');
      await shop.hover();
      await expect(shop).not.toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
      await expect(shop).toHaveCSS('transform', 'none');
      await expect(shop).toHaveCSS('border-radius', '8px');
      await expect(selected).toHaveCSS('background-color', fill);
    }
  });
}
