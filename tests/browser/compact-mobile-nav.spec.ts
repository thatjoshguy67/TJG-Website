import { expect, test, type Locator } from '@playwright/test';

async function expectCompactPill(tabs: Locator) {
  const selected = tabs.locator('.mobile-nav-tab--active');
  await expect(selected).toHaveCSS('width', '52px');
  await expect(selected).toHaveCSS('height', '44px');
  await expect(selected).toHaveCSS('box-shadow', 'none');
  await expect.poll(() => selected.evaluate(tab => {
    const pill = getComputedStyle(tab, '::after');
    return [pill.width, pill.height, pill.left, pill.right, pill.borderRadius];
  })).toEqual(['60px', '44px', '-4px', '-4px', '999px']);
  await expect(tabs).toHaveCSS('padding-inline-start', '8px');
  await expect(tabs).toHaveCSS('padding-inline-end', '8px');
}

test.use({ viewport: { width: 390, height: 800 } });

test('the separate mobile navigation override can be enabled in feature flags', async ({ page, context, baseURL }) => {
  await context.addCookies([
    { name: 'ff-sesl-redesign-enabled', value: 'true', url: baseURL! },
    { name: 'ff-compact-mobile-nav-enabled', value: 'false', url: baseURL! },
  ]);
  await page.goto('/settings/feature-flags');
  const toggle = page.getByRole('switch', { name: 'Compact Mobile Nav Enabled' });
  await expect(toggle).not.toBeChecked();
  await page.locator('label[for="flag-toggle-compact-mobile-nav-enabled"]:visible').click();
  await expect(toggle).toBeChecked();
  await page.goto('/contact');
  await expect(page.locator('.mobile-nav-tabs')).toHaveAttribute('data-scroll-labels', 'shown');
});

for (const [sesl, compact] of [[true, true], [true, false], [false, true]]) {
  test(`scrolling tab labels with SESL=${sesl}, compact=${compact}`, async ({ page, context, baseURL }) => {
    await context.addCookies([
      { name: 'ff-sesl-redesign-enabled', value: String(sesl), url: baseURL! },
      { name: 'ff-compact-mobile-nav-enabled', value: String(compact), url: baseURL! },
      { name: 'ff-blog-enabled', value: 'false', url: baseURL! },
    ]);
    await page.goto('/contact');
    await page.addStyleTag({ content: '#main-content { min-height: 2400px !important }' });
    if (sesl) await expect(page.locator('html')).toHaveAttribute('data-sesl-redesign');
    else await expect(page.locator('html')).not.toHaveAttribute('data-sesl-redesign');
    const tabs = page.locator('.mobile-nav-tabs');
    const home = tabs.getByRole('link', { name: 'Home' });
    const label = home.locator('.mobile-nav-label');
    const scroll = (y: number) => page.evaluate(top => window.scrollTo({ top, behavior: 'instant' }), y);
    await expect(label).toHaveCSS('opacity', '1');
    if (!sesl || !compact) {
      await scroll(600);
      await expect(tabs).not.toHaveAttribute('data-scroll-labels');
      await expect(label).toHaveCSS('opacity', '1');
      return;
    }

    await expect(tabs).toHaveAttribute('data-scroll-labels', 'shown');
    const before = await tabs.boundingBox();
    await scroll(600);
    await expect(label).toHaveCSS('opacity', '0');
    await expect(home).toHaveAccessibleName('Home');
    await expect.poll(() => home.evaluate(link => {
      const icon = link.querySelector('svg')!.getBoundingClientRect();
      const box = link.getBoundingClientRect();
      return Math.abs(icon.y + icon.height / 2 - box.y - box.height / 2);
    })).toBeLessThan(1);
    await expect(tabs).toHaveCSS('width', '172px');
    await expect(tabs).toHaveCSS('height', '52px');
    await expectCompactPill(tabs);
    await scroll(598);
    await expect(tabs).toHaveAttribute('data-scroll-labels', 'hidden');
    await scroll(560);
    await expect(label).toHaveCSS('opacity', '1');
    await expect.poll(() => tabs.boundingBox()).toEqual(before);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await scroll(700);
    await expect(label).toHaveCSS('opacity', '0');
    await scroll(0);
    await expect(label).toHaveCSS('opacity', '1');
    await page.setViewportSize({ width: 900, height: 800 });
    await expect(tabs).not.toHaveAttribute('data-scroll-labels');
    await page.setViewportSize({ width: 390, height: 800 });
    await expect(tabs).toHaveAttribute('data-scroll-labels', 'shown');
  });
}

test('the selection keeps one outline and search tracks the rail as labels hide and return', async ({ page, context, baseURL }) => {
  await page.emulateMedia({ colorScheme: 'dark', reducedMotion: 'no-preference' });
  await context.addCookies(['sesl-redesign', 'compact-mobile-nav', 'blog'].map(flag => ({
    name: `ff-${flag}-enabled`, value: 'true', url: baseURL!,
  })));
  await page.goto('/blog');
  await page.addStyleTag({ content: '#main-content { min-height: 2400px !important }' });
  const tabs = page.locator('.mobile-nav-tabs');
  const active = tabs.locator('.mobile-nav-tab--active');
  await expect(tabs).toHaveAttribute('data-scroll-labels', 'shown');
  await active.dispatchEvent('pointerdown', { pointerType: 'touch', pointerId: 1, isPrimary: true, button: 0 });
  await expect(active).toHaveClass(/is-pressed/);
  for (const top of [600, 400]) {
    const frames = await active.evaluate(async (tab, y) => {
      const rail = tab.parentElement!;
      const search = document.querySelector('.mobile-search-fab')!;
      // A rounded endpoint can precede transitionend. Finish the previous
      // resize so WebKit doesn't shorten the reverse transition.
      await Promise.all(rail.getAnimations().map(animation => animation.finished));
      window.scrollTo({ top: y, behavior: 'instant' });
      const samples = [];
      const start = performance.now();
      do {
        await new Promise(requestAnimationFrame);
        const pill = getComputedStyle(tab, '::after');
        const padding = parseFloat(getComputedStyle(rail).paddingInlineStart);
        const tabs = rail.getBoundingClientRect();
        const fab = search.getBoundingClientRect();
        samples.push({
          size: fab.width,
          alignmentError: Math.max(Math.abs(fab.width - tabs.height), Math.abs(fab.height - tabs.height),
            Math.abs(fab.top - tabs.top), Math.abs(fab.left - tabs.right - 5)),
          left: parseFloat(pill.left),
          edge: padding + parseFloat(pill.left),
          single: getComputedStyle(tab, '::before').content === 'none'
            && getComputedStyle(tab).backgroundColor === 'rgba(0, 0, 0, 0)'
            && pill.backgroundImage !== 'none',
        });
      } while (performance.now() - start < 3000 &&
        (samples.at(-1)!.size !== (y === 600 ? 52 : 56) || samples.at(-1)!.left !== (y === 600 ? -4 : 0)));
      return samples;
    }, top);
    expect(frames.some(frame => frame.left < 0 && frame.left > -4)).toBe(true);
    expect(frames.some(frame => frame.size > 52 && frame.size < 56)).toBe(true);
    expect(Math.max(...frames.map(frame => frame.alignmentError))).toBeLessThan(0.1);
    expect(frames.at(-1)?.size).toBe(top === 600 ? 52 : 56);
    expect(frames.every(frame => frame.single && Math.abs(frame.edge - 4) < 0.1)).toBe(true);
    expect(frames.at(-1)?.left).toBe(top === 600 ? -4 : 0);
  }
  await active.dispatchEvent('pointercancel', { pointerId: 1 });
});

test('four compact tabs stay centred with search and expand when it opens', async ({ page, context, baseURL }) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  await context.addCookies(['sesl-redesign', 'compact-mobile-nav', 'blog'].map(flag => ({
    name: `ff-${flag}-enabled`, value: 'true', url: baseURL!,
  })));
  await page.goto('/blog');
  await page.addStyleTag({ content: '#main-content { min-height: 2400px !important }' });
  const tabs = page.locator('.mobile-nav-tabs');
  const search = page.locator('.mobile-search-fab');
  await expect(search).toBeEnabled();
  await expect(tabs).toHaveAttribute('data-scroll-labels', 'shown');
  await page.evaluate(() => window.scrollTo({ top: 600, behavior: 'instant' }));
  await expect(tabs).toHaveCSS('width', '224px');
  await expect(tabs).toHaveCSS('height', '52px');
  await expectCompactPill(tabs);
  const rail = (await tabs.boundingBox())!;
  const fab = (await search.boundingBox())!;
  expect(fab.width).toBe(rail.height);
  expect(fab.height).toBe(rail.height);
  expect(fab.x - rail.x - rail.width).toBeCloseTo(5, 0);
  expect(fab.y + fab.height / 2).toBeCloseTo(rail.y + rail.height / 2, 0);
  expect(rail.x).toBeCloseTo(390 - fab.x - fab.width, 0);
  // Sample the first frame before the anchor's own delayed max-width transition can move it.
  const freeze = await page.addStyleTag({ content: `
    .floating-search-anchor[data-fab-state=open] { transition-delay: 10s !important; }
    .floating-search-bar { animation-play-state: paused !important; }
  ` });
  await search.click();
  const start = await page.locator('.floating-search-anchor[data-fab-state=open] .floating-search-bar').evaluate(el => {
    const rect = el.getBoundingClientRect();
    return { centre: rect.x + rect.width / 2, width: rect.width, y: rect.y };
  });
  await freeze.evaluate(el => el.parentNode?.removeChild(el));
  expect(start.width).toBeCloseTo(fab.width, 0);
  expect(start.centre).toBeCloseTo(fab.x + fab.width / 2, 0);
  expect(Math.abs(start.y - fab.y)).toBeLessThan(1);
  await expect(tabs).toHaveCSS('width', '304px');
  await expect(tabs).toHaveCSS('height', '56px');
  await expect(tabs.locator('.mobile-nav-label').first()).toHaveCSS('opacity', '1');
});

test('contact actions and compact navigation animate independently', async ({ page, context, baseURL }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await context.addCookies(['sesl-redesign', 'compact-mobile-nav'].map(flag => ({
    name: 'ff-' + flag + '-enabled', value: 'true', url: baseURL!,
  })));
  await page.goto('/contact');
  const toggle = page.getByRole('button', { name: /^Email/ });
  const icon = toggle.locator('.ui-row-leading');
  const title = toggle.locator('.ui-row-title > span');
  await expect(toggle).toHaveAttribute('aria-expanded', 'false');
  const start = (await icon.boundingBox())!.x;
  await toggle.click();
  await expect(title).toHaveCSS('transform', 'matrix(1.24, 0, 0, 1.24, 0, 0)');
  await expect.poll(async () => (await icon.boundingBox())!.x).toBeGreaterThan(start + 100);
  const compose = page.getByRole('link', { name: 'Compose' });
  await expect(compose).toHaveAttribute('href', /^mailto:/);
  await compose.press('Escape');
  await expect(toggle).toBeFocused();
  await expect.poll(async () => (await icon.boundingBox())!.x).toBeCloseTo(start, 0);
  await expect(compose).toHaveCount(0);

  await page.addStyleTag({ content: '#main-content { min-height: 2400px !important }' });
  await page.evaluate(() => { (document.activeElement as HTMLElement)?.blur(); window.scrollTo({ top: 600, behavior: 'instant' }); });
  const tabs = page.locator('.mobile-nav-tabs');
  await expect(tabs).toHaveAttribute('data-scroll-labels', 'hidden');
  const link = tabs.getByRole('link', { name: 'Home' });
  const scale = () => link.evaluate(el => getComputedStyle(el, '::after').scale);
  const touch = { pointerType: 'touch', pointerId: 13, isPrimary: true, button: 0 };
  await link.dispatchEvent('pointerdown', touch);
  await expect.poll(scale).toBe('0.95');
  await link.dispatchEvent('pointercancel', touch);
  await expect.poll(scale).toBe('none');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await link.dispatchEvent('pointerdown', touch);
  expect(await scale()).toBe('none');
  await link.dispatchEvent('pointercancel', touch);
});
