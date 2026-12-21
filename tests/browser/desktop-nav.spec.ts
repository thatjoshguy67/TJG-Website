import { expect, test } from '@playwright/test';

for (const scheme of ['dark', 'light'] as const) {
  test(`desktop selection keeps one surface on hover in ${scheme} mode`, async ({ page, context, baseURL }) => {
    await context.addCookies(['sesl-redesign', 'blog', 'corner-smoothing'].map(flag => ({
      name: `ff-${flag}-enabled`, value: 'true', url: baseURL!,
    })));
    await page.setViewportSize({ width: 1360, height: 840 });
    await page.emulateMedia({ colorScheme: scheme, reducedMotion: 'no-preference' });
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
      // Wait for the shared manager to apply the path to the original link.
      await expect(selected).toHaveAttribute('data-state', 'ready');
      await expect(selected).toHaveCSS('border-radius', '8px');
      const fill = await selected.evaluate(el => getComputedStyle(el).backgroundColor);
      expect(fill).not.toBe('rgba(0, 0, 0, 0)');
      await selected.hover();
      await expect(selected).toHaveCSS('background-color', fill);
      await expect(selected).toHaveCSS('transform', 'none');
      const label = shop.locator('.nav-label');
      await expect(label).toHaveCSS('font-weight', '400');
      if (expanded) await label.evaluate(el => {
        el.addEventListener('transitionrun', event => {
          if ((event as TransitionEvent).propertyName === 'font-weight') el.setAttribute('data-weight-animated', '');
        });
      });
      await shop.hover();
      if (expanded) {
        await expect(label).toHaveAttribute('data-weight-animated', '');
        await expect(label).toHaveCSS('font-weight', '700');
        await expect(selected.locator('.nav-label-selected')).toHaveCSS('font-weight', '700');
      }
      await expect(shop).not.toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
      await expect(shop).toHaveCSS('transform', 'none');
      await expect(shop).toHaveCSS('border-radius', '8px');
      await expect(selected).toHaveCSS('background-color', fill);
      await page.mouse.move(800, 250);
      await expect(label).toHaveCSS('font-weight', '400');
    }
  });
}

test('article search stays centred between the navigation and the outline', async ({ page, context, baseURL }) => {
  await context.addCookies(['sesl-redesign', 'blog', 'in-post-search-bar'].map(flag => ({
    name: `ff-${flag}-enabled`, value: 'true', url: baseURL!,
  })));
  await page.setViewportSize({ width: 860, height: 900 });
  await page.goto('/blog/oneui-design-kit');
  await expect(page.locator('[data-has-outline]')).toHaveCount(1);
  const main = page.getByRole('main');
  const article = main.locator('.post-reading-content');
  const bar = main.locator('.post-search-bar');
  const difference = async () => {
    const content = await article.boundingBox();
    const search = await bar.boundingBox();
    return Math.abs((content!.x + content!.width / 2) - (search!.x + search!.width / 2));
  };
  for (const width of [860, 1440, 1920]) {
    await page.setViewportSize({ width, height: 900 });
    await expect(bar).toBeVisible();
    await expect.poll(difference).toBeLessThan(1);
    await bar.locator('input').focus();
    const available = (await article.boundingBox())!.width - 40;
    await expect(bar).toHaveCSS('width', Math.min(720, available) + 'px');
    await expect.poll(difference).toBeLessThan(1);
    await bar.locator('input').blur();
    await expect(bar).toHaveCSS('width', '440px');
  }
});

test('drawer overlays the blog and dismisses on Escape or outside click at both widths', async ({ page, context, baseURL }) => {
  await context.addCookies(['sesl-redesign', 'blog'].map(flag => ({
    name: `ff-${flag}-enabled`, value: 'true', url: baseURL!,
  })));
  await page.goto('/blog');
  const rail = page.locator('.desktop-nav');
  const expand = rail.getByRole('button', { name: 'Expand navigation' });
  const bounds = () => page.locator('#main-content .main-content, .top-app-bar, #main-content .floating-search-bar').evaluateAll(elements =>
    elements.map(el => {
      const { left, width } = el.getBoundingClientRect();
      return [Math.round(left), Math.round(width)];
    }));
  for (const width of [1200, 800]) {
    await page.setViewportSize({ width, height: 840 });
    await expect(page.locator('#main-content .floating-search-bar')).toBeVisible();
    await expect(rail).toHaveCSS('width', '72px');
    // Let the toolbar's viewport-resize transition settle before measuring.
    await expect.poll(async () => {
      const main = await page.locator('#main-content .main-content').boundingBox();
      const bar = await page.locator('.top-app-bar').boundingBox();
      return Math.abs(main!.x - bar!.x) + Math.abs(main!.width - bar!.width);
    }).toBeLessThan(.1);
    const before = await bounds();
    await expand.click();
    await expect(rail).toHaveCSS('width', '300px');
    const geometry = await rail.evaluate(nav => {
      const drawer = nav.getBoundingClientRect();
      const toggle = nav.querySelector('.sidebar-toggle')!.getBoundingClientRect();
      const row = nav.querySelector('a[aria-current="page"]')!.getBoundingClientRect();
      const settings = nav.querySelector('a[href="/settings"]')!.getBoundingClientRect();
      return {
        top: toggle.top - drawer.top, left: toggle.left - drawer.left,
        right: drawer.right - row.right, bottom: drawer.bottom - settings.bottom,
        toggle: toggle.width, row: row.width,
      };
    });
    expect(geometry).toEqual({ top: 14, left: 14, right: 14, bottom: 14, toggle: 44, row: 272 });
    await expect(rail.locator('a[aria-current="page"] .nav-label-selected')).toHaveCSS('font-weight', '700');
    for (const label of await rail.locator('a:not([aria-current]) .nav-label').all()) {
      await expect(label).toHaveCSS('font-weight', '400');
    }
    expect(await bounds()).toEqual(before);
    if (width === 1200) await page.keyboard.press('Escape');
    else await page.mouse.click(640, 200);
    await expect(rail).toHaveCSS('width', '72px');
    expect(await bounds()).toEqual(before);
  }
});

test('drawer spring keeps icons, page and toolbar fixed and reverses in place', async ({ page, context, baseURL }) => {
  await context.addCookies([{ name: 'ff-sesl-redesign-enabled', value: 'true', url: baseURL! }]);
  await page.setViewportSize({ width: 1200, height: 830 });
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/settings');
  const pane = page.locator('.desktop-nav');
  await pane.getByRole('button', { name: 'Expand navigation' }).click();
  await expect(pane).toHaveCSS('width', '300px');
  await expect(pane.locator('a[href="/settings"] .nav-label-selected')).toHaveCSS('font-weight', '700');
  await expect(pane.locator('a[href="/"] .nav-label')).toHaveCSS('font-weight', '400');
  const frames = await pane.evaluate(async nav => {
    const toggle = nav.querySelector<HTMLElement>('.sidebar-toggle')!;
    const icon = () => nav.querySelector('a[href="/"] svg')!.getBoundingClientRect();
    const main = document.querySelector('.main-content')!;
    const toolbar = document.querySelector('.top-app-bar')!;
    const sample = () => ({
      width: nav.getBoundingClientRect().width, page: main.getBoundingClientRect().left,
      x: icon().left, y: icon().top,
      toggle: toggle.getBoundingClientRect().left, contentWidth: main.getBoundingClientRect().width,
      toolbar: toolbar.getBoundingClientRect().left, toolbarWidth: toolbar.getBoundingClientRect().width,
    });
    const frames = [sample()];
    for (const duration of [520, 125, 520, 520]) {
      toggle.click();
      const start = performance.now();
      do {
        await new Promise(requestAnimationFrame);
        frames.push(sample());
      } while (performance.now() - start < duration);
    }
    return frames;
  });
  const widths = frames.map(frame => frame.width);
  expect(Math.min(...widths)).toBeCloseTo(72);
  expect(widths.at(-1)).toBeCloseTo(300);
  expect(widths.some(value => value > 100 && value < 275)).toBe(true);
  for (const key of ['x', 'y', 'toggle', 'page', 'contentWidth', 'toolbar', 'toolbarWidth'] as const) {
    const positions = frames.map(frame => frame[key]);
    expect(Math.max(...positions) - Math.min(...positions), key).toBeLessThan(1);
  }
  expect(frames[0].page).toBeLessThan(frames[0].width);
});

test('dragging the drawer controls its surface and releases to a rail without motion when requested', async ({ page, context, baseURL }) => {
  await context.addCookies([{ name: 'ff-sesl-redesign-enabled', value: 'true', url: baseURL! }]);
  await page.setViewportSize({ width: 1200, height: 830 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/settings');
  const pane = page.locator('.desktop-nav');
  await pane.getByRole('button', { name: 'Expand navigation' }).click();
  const handle = pane.getByRole('separator', { name: 'Resize navigation' });
  await expect(handle).toBeVisible();
  const box = (await handle.boundingBox())!;
  const x = box.x + box.width / 2, y = box.y + box.height / 2;
  const alpha = () => pane.evaluate(nav => +getComputedStyle(nav, '::before').opacity);
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x - 170, y, { steps: 4 });
  await expect(pane).toHaveCSS('width', '130px');
  await expect.poll(alpha).toBeGreaterThan(0);
  await expect.poll(alpha).toBeLessThan(.95);
  await page.mouse.up();
  await expect(pane).toHaveCSS('width', '72px');
  await expect.poll(alpha).toBe(0);
  await pane.getByRole('button', { name: 'Expand navigation' }).click();
  await expect(pane).toHaveCSS('width', '300px');
  await expect.poll(alpha).toBe(1);
  expect(await pane.evaluate(nav => nav.getAnimations().length)).toBe(0);
});

test('drawer cycles keyboard focus and restores it on a platform close request', async ({ page, context, baseURL }) => {
  await context.addCookies([{ name: 'ff-sesl-redesign-enabled', value: 'true', url: baseURL! }]);
  await page.setViewportSize({ width: 844, height: 320 });
  await page.addInitScript(() => {
    Object.defineProperty(window, 'CloseWatcher', { value: class extends EventTarget {
      constructor() { super(); window.addEventListener('test-close', this.close); }
      close = () => this.dispatchEvent(new Event('close'));
      destroy() { window.removeEventListener('test-close', this.close); }
    } });
  });
  await page.goto('/settings');
  const nav = page.locator('.desktop-nav');
  const toggle = nav.locator('.sidebar-toggle');
  await toggle.click();
  await expect(toggle).toBeFocused();
  await expect(nav.locator('a[href="/contact"]')).toBeInViewport({ ratio: 1 });
  await page.addStyleTag({ content: 'html { font-size: 200% !important; }' });
  await page.keyboard.press('Shift+Tab');
  await expect(nav.getByRole('separator')).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(toggle).toBeFocused();
  await page.keyboard.press('ArrowDown');
  await expect(nav.locator('a:focus')).toBeInViewport();
  await page.keyboard.press('ArrowUp');
  await page.keyboard.press('ArrowUp');
  await expect(nav.locator('a:focus')).toBeInViewport({ ratio: 1 });
  await page.evaluate(() => window.dispatchEvent(new Event('test-close')));
  await expect(toggle).toBeInViewport({ ratio: 1 });
  await expect(toggle).toHaveAttribute('aria-expanded', 'false');
  await expect(toggle).toBeFocused();
});
