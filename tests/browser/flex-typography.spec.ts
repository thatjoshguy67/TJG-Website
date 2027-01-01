import { expect, test, type Locator } from '@playwright/test';

test.use({ viewport: { width: 390, height: 844 }, colorScheme: 'light', reducedMotion: 'no-preference' });

test.beforeEach(async ({ context, baseURL }) => {
  await context.addCookies(['sesl-redesign', 'blog', 'in-post-search-bar', 'compact-mobile-nav',
    'one-ui-sans-flex', 'one-ui-sans-flex-effects', 'corner-smoothing'].map(key => ({
    name: `ff-${key}-enabled`, value: String(key !== 'corner-smoothing'), url: baseURL!,
  })));
});

const axes = (node: Locator) => node.evaluate(el => getComputedStyle(el).fontVariationSettings);

test('Command K keeps the full Flex face unloaded until other scripts need it', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.addInitScript(() => Object.defineProperty(navigator, 'platform', { value: 'MacIntel' }));
  const requests = new Set<string>();
  page.on('request', request => {
    const url = new URL(request.url());
    if (/\/fonts\/(flex-(western|extended)-|OneUISansFlex-)/.test(url.pathname)) {
      requests.add(url.pathname.split('/').pop()!);
    }
  });
  // Use the real bundled fonts. Keep the full fallback test independent of the CDN.
  await page.route('**/fonts/OneUISansFlex-VF.woff2', route => route.fulfill({
    path: 'public/fonts/oneuisans-subset.woff2', contentType: 'font/woff2',
    headers: { 'Access-Control-Allow-Origin': '*' },
  }));
  await page.goto('/blog');
  await expect(page.locator('.top-app-bar[data-layout-ready]')).toBeAttached();
  await page.keyboard.press('Meta+k');
  const chip = page.locator('.floating-search-bar kbd');
  await expect(chip).toHaveText('Esc');
  await page.keyboard.press('Escape');
  await expect(chip).toHaveText('⌘ K');
  await expect(chip).toBeVisible();
  await page.evaluate(async () => { await document.fonts.ready; });
  const preloaded = await page.locator('link[as="font"][href*="flex-western-"], link[as="font"][href*="OneUISansFlex-Latin"]').getAttribute('href');
  expect([...requests]).toEqual([preloaded!.split('/').pop()]);
  if (preloaded!.includes('flex-western-')) {
    await page.evaluate(async () => {
      // Chromium's FontFaceSet.load requests *all* matching ranges, including
      // the universal fallback. Render real text to exercise CSS font selection.
      const sample = document.createElement('span');
      sample.style.font = '400 16px "One UI Sans Flex"';
      sample.textContent = 'Łódź';
      document.body.prepend(sample);
      // Force layout before WebKit resolves the previous ready promise.
      sample.getBoundingClientRect();
      await new Promise(requestAnimationFrame);
      await document.fonts.ready;
      sample.remove();
    });
    await expect.poll(() => [...requests].at(-1)).toMatch(/^flex-extended-/);
  }
  await page.evaluate(async () => { await document.fonts.load('400 16px "One UI Sans Flex"', 'Ω'); });
  expect([...requests].at(-1)).toBe('OneUISansFlex-VF.woff2');
});

test('the local face loads while the Flex download is pending', async ({ page }) => {
  let release!: () => void;
  const blocked = new Promise<void>(resolve => { release = resolve; });
  await page.route(/\/fonts\/(?:flex-(?:western|extended)-[a-f0-9]+|OneUISansFlex-(?:Latin|VF))\.woff2/, async route => {
    await blocked;
    await route.fulfill({ path: 'public/fonts/oneuisans-subset.woff2', contentType: 'font/woff2' });
  });
  const loaded = (family: string) => page.evaluate(name => Array.from(document.fonts)
    .some(face => face.family.replace(/["']/g, '') === name && face.status === 'loaded'), family);
  try {
    await page.goto('/contact', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('link[rel="preload"][href="/fonts/oneuisans-subset.woff2"]')).toBeAttached();
    await expect.poll(() => loaded('One UI Sans')).toBe(true);
    expect(await loaded('One UI Sans Flex')).toBe(false);
  } finally {
    release();
  }
  await expect.poll(() => loaded('One UI Sans Flex')).toBe(true);
});

test('Flex and effects can be disabled independently', async ({ context, page, baseURL }) => {
  for (const [font, effects] of [[true, false], [false, true]]) {
    await context.addCookies([
      { name: 'ff-one-ui-sans-flex-enabled', value: String(font), url: baseURL! },
      { name: 'ff-one-ui-sans-flex-effects-enabled', value: String(effects), url: baseURL! },
    ]);
    await page.goto('/');
    await expect(page.locator('html')).not.toHaveAttribute('data-flex-effects');
    await expect(page.locator('.hero-name-entrance')).toHaveCount(1);
    await expect(page.locator('.hero-name-entrance')).toBeVisible();
    await expect(page.locator('[data-flex-text]')).toHaveCount(0);
    expect(await page.locator('html').getAttribute('data-one-ui-sans-flex')).toBe(font ? 'true' : null);
  }
});

test('the font playground previews all axes without changing the page', async ({ page, context, baseURL }) => {
  // Exercise the controls even when the font CDN is unavailable.
  await page.route(/\/fonts\/(?:flex-(?:western|extended)-[a-f0-9]+|OneUISansFlex-(?:Latin|VF))\.woff2/, route => route.fulfill({
    path: 'public/fonts/oneuisans-subset.woff2', contentType: 'font/woff2',
  }));
  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto('/playground/type-lab');
  const card = page.getByRole('group', { name: 'One UI Sans Flex', exact: true });
  const sample = card.getByRole('textbox', { name: 'Sample text' });
  const small = card.getByRole('textbox', { name: 'Small text sample' });
  const slider = (name: string) => card.getByRole('slider', { name, exact: true });
  await expect(card.getByRole('slider')).toHaveCount(6);
  const initial = await axes(sample);
  const heading = page.locator('.top-app-bar-hero-title');
  await expect(slider('Width')).toHaveAttribute('min', '60');
  await expect(slider('Width')).toHaveAttribute('max', '151');
  await expect(sample).toHaveValue('Open a new window ·');
  await expect(small).toHaveValue(/29\.90 · Ångström · Việt ngữ/);
  for (const [name, values] of [
    ['Thin 9', [100, 125, -75, 1, 100, 144]],
    ['Wide rounded italic', [900, 151, 75, 1, 100, 18]],
    ['Narrow rounded italic', [900, 60, 75, 1, 100, 8]],
    ['Classic wide', [400, 125, 0, 0, 0, 18]],
    ['Expanded', [540, 151, 0, 0, 0, 18]],
    ['Narrow text', [400, 60, 0, 0, 0, 18]],
    ['Narrow Black', [900, 60, 0, 0, 0, 18]],
    ['Rounded Black', [900, 60, 75, 0, 100, 8]],
  ] as const) {
    await card.getByRole('button', { name }).click();
    expect(await card.getByRole('slider').evaluateAll(nodes =>
      nodes.map(node => (node as HTMLInputElement).valueAsNumber))).toEqual(values);
    await expect(small).toHaveCSS('font-variation-settings', await axes(sample));
  }
  await sample.fill('Quick brown fox');
  await small.fill('Small 9');
  await card.getByRole('button', { name: 'List press' }).click();
  await expect(slider('Weight')).toHaveValue('400');
  await expect(slider('Width')).toHaveValue('100');
  await expect(slider('Grade')).toHaveValue('-20');
  await card.getByRole('button', { name: 'Mobile tab' }).click();
  await expect(slider('Weight')).toHaveValue('600');
  await expect(slider('Width')).toHaveValue('100');
  await expect(slider('Roundness')).toHaveValue('0');
  await expect(slider('Optical size')).toHaveValue('10');
  await slider('Italic').press('ArrowRight');
  await expect(sample).toHaveCSS('font-variation-settings', /"ital" 0.01/);
  await slider('Optical size').press('End');
  await expect(sample).toHaveCSS('font-variation-settings', /"opsz" 144/);
  await slider('Grade').press('Home');
  await expect(sample).toHaveCSS('font-variation-settings', /"GRAD" -75/);
  await expect(small).toHaveCSS('font-variation-settings', /"GRAD" -75/);
  expect(await axes(heading)).not.toContain('"GRAD" -75');
  expect(await card.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
  await card.getByRole('button', { name: 'Reset axes' }).click();
  await expect(sample).toHaveValue('Quick brown fox');
  await expect(small).toHaveValue('Small 9');
  await expect(small).toHaveCSS('font-variation-settings', initial);
  await expect(sample).toHaveCSS('font-variation-settings', initial);
  await context.addCookies([{ name: 'ff-one-ui-sans-flex-enabled', value: 'false', url: baseURL! }]);
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Example unavailable' })).toBeVisible();
  await expect(card).toHaveCount(0);
});

test('collapse follows the header, taps settle, and the compact rail condenses', async ({ page }) => {
  await page.goto('/contact');
  await page.addStyleTag({ content: '#main-content {min-height: 2600px}' });
  const heading = page.locator('.top-app-bar-hero-title');
  const label = page.locator('.mobile-nav-tab--active .mobile-nav-label');
  await expect(heading).toHaveCSS('font-variation-settings', /"opsz" 34/);
  expect(await axes(heading)).not.toContain('ROND');
  await expect(label).toHaveCSS('font-variation-settings', /"ROND" 0/);
  await expect(label).toHaveCSS('font-weight', '600');
  await expect(label).toHaveCSS('font-variation-settings', /"wdth" 100/);
  const inactive = page.locator('.mobile-nav-tab:not(.mobile-nav-tab--active) .mobile-nav-label').first();
  await expect(inactive).toHaveCSS('font-weight', '400');
  await expect(inactive).toHaveCSS('font-variation-settings', await axes(label));
  expect(await label.evaluate(el => el.scrollWidth <= el.clientWidth + 1)).toBe(true);
  const title = page.locator('.ui-row-title').first();
  await title.hover();
  await page.mouse.down();
  await expect(title).toHaveCSS('font-variation-settings', '"GRAD" -20');
  await page.mouse.move(4, 4);
  await page.mouse.up();
  await expect(title).toHaveCSS('font-variation-settings', '"GRAD" 0');
  await page.evaluate(() => window.scrollTo({ top: 600, behavior: 'instant' }));
  await expect(label).toHaveCSS('font-variation-settings', /"wdth" 85/);
  const compact = page.locator('.top-app-bar-title-text');
  await expect(compact).toHaveCSS('font-variation-settings', /"opsz" 20/);
  expect(await axes(compact)).not.toContain('ROND');
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
  await expect(label).toHaveCSS('font-variation-settings', /"wdth" 100/);
  await expect(heading).toHaveCSS('font-weight', '600');
});

test('list presses change only grade on both lines and skip disabled items', async ({ page }) => {
  await page.goto('/playground/section');
  await page.evaluate(() => document.fonts.ready);
  const main = page.getByRole('main');
  const info = main.locator('.ui-row[data-row-kind="information"]').filter({ hasText: 'Site appearance' });
  const toggle = main.locator('label[for="demo-list-switch"]');
  for (const row of [info, toggle]) {
    const title = row.locator('.ui-row-title');
    const summary = row.locator('.ui-row-summary');
    await title.hover();
    const height = await row.evaluate(el => el.clientHeight);
    const resting = await axes(title);
    const secondary = await axes(summary);
    await page.mouse.down();
    await expect(title).toHaveCSS('font-variation-settings', '"GRAD" -20');
    await expect(title).toHaveCSS('font-weight', '400');
    await expect(summary).toHaveCSS('font-variation-settings', '"GRAD" -20');
    await expect(summary).toHaveCSS('font-weight', '400');
    expect(await row.evaluate(el => el.clientHeight)).toBe(height);
    await page.mouse.up();
    await expect(title).toHaveCSS('font-variation-settings', resting);
    await expect(title).toHaveCSS('font-weight', '400');
    await expect(summary).toHaveCSS('font-variation-settings', secondary);
  }
  await expect(info).not.toHaveAttribute('tabindex');
  await info.evaluate(el => el.setAttribute('aria-disabled', 'true'));
  await info.hover();
  await page.mouse.down();
  await expect(info).not.toHaveClass(/is-pressed/);
  await page.mouse.up();
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await toggle.hover();
  await page.mouse.down();
  await expect(toggle.locator('.ui-row-title')).toHaveCSS('font-variation-settings', '"GRAD" 0');
  await page.mouse.up();
});

test('pressing a flag preserves both lines of text and both dividers', async ({ page }) => {
  await page.goto('/settings/feature-flags');
  const row = page.locator('.ui-row').filter({ has: page.locator('#flag-label-one-ui-sans-flex-enabled') });
  await row.scrollIntoViewIfNeeded();
  await page.evaluate(() => document.fonts.ready);
  const geometry = () => row.evaluate(el => {
    const range = document.createRange();
    range.selectNodeContents(el.querySelector('.ui-row-content')!);
    return {
      height: el.clientHeight,
      lines: Array.from(range.getClientRects(), line => line.width),
      dividers: [el, el.nextElementSibling!].map(node => getComputedStyle(node, '::before').opacity),
    };
  });
  const before = await geometry();
  expect(before.dividers).toEqual(['1', '1']);
  await row.locator('.ui-row-summary').hover();
  await page.mouse.down();
  await expect(row.locator('.ui-row-summary')).toHaveCSS('font-variation-settings', '"GRAD" -20');
  expect(await geometry()).toEqual(before);
  await page.mouse.up();
});

test('toolbar text squeezes without changing the button size', async ({ page }) => {
  await page.goto('/settings/feature-flags');
  await page.evaluate(() => document.fonts.ready);
  const select = page.getByRole('button', { name: 'Select overrides' });
  await select.click();
  const cancel = page.getByRole('button', { name: 'Cancel', exact: true });
  await expect(cancel).toBeVisible();
  await cancel.click();
  await expect(select).toBeVisible();
  const label = select.locator('.flex-action-label > span');
  await select.hover();
  const before = await select.evaluate(el => el.clientWidth);
  const resting = await axes(label);
  await page.mouse.down();
  await expect(label).toHaveCSS('font-variation-settings', /"wdth" 97/);
  await expect(label).toHaveCSS('font-variation-settings', /"GRAD" -20/);
  await expect(label).toHaveCSS('font-weight', '600');
  expect(await select.evaluate(el => el.clientWidth)).toBe(before);
  await page.mouse.move(5, 350);
  await page.mouse.up();
  await expect(label).toHaveCSS('font-variation-settings', resting);
});

test('active and hovered drawer tabs share the wider bold setting', async ({ page }) => {
  await page.setViewportSize({ width: 1360, height: 840 });
  await page.goto('/blog');
  const drawer = page.locator('.desktop-nav');
  await drawer.getByRole('button', { name: 'Expand navigation' }).click();
  const selected = drawer.locator('.nav-label-selected');
  const home = drawer.locator('a[href="/"] .nav-label');
  await expect(selected).toHaveCSS('font-weight', '700');
  await expect(selected).toHaveCSS('font-variation-settings', /"wdth" 104/);
  await expect(home).toHaveCSS('font-variation-settings', /"wdth" 100/);
  if (await page.evaluate(() => matchMedia('(hover: hover)').matches)) {
    await home.hover();
    await expect(home).toHaveCSS('font-weight', '700');
    await expect(home).toHaveCSS('font-variation-settings', /"wdth" 104/);
    await page.mouse.move(800, 250);
    await expect(home).toHaveCSS('font-weight', '400');
    await expect(home).toHaveCSS('font-variation-settings', /"wdth" 100/);
  }
});

test('hero letters condense and lighten on hover and tap without moving the name', async ({ page, hasTouch }) => {
  await page.goto('/');
  const name = page.locator('.hero-name [data-flex-text="inverse"]');
  await expect(name).toHaveCount(1);
  await expect(name).toBeVisible();
  await expect(page.locator('.hero-name')).toHaveCSS('opacity', '1');
  await page.evaluate(() => document.fonts.ready);
  const letter = name.locator('.flex-cell').nth(2);
  const glyph = letter.locator('.flex-glyph');
  const width = await name.evaluate(el => el.getBoundingClientRect().width);
  await letter.hover();
  await expect(glyph).toHaveCSS('font-variation-settings', /"wdth" 9[0-5]/);
  await expect(glyph).toHaveCSS('font-variation-settings', /"wght" [23]\d\d/);
  expect(await axes(glyph)).not.toContain('ROND');
  await expect(glyph).toHaveCSS('transform', 'none');
  expect(await axes(glyph)).not.toContain('ital');
  expect(await name.evaluate(el => el.getBoundingClientRect().width)).toBe(width);
  await page.mouse.move(0, 0);
  await expect(glyph).toHaveCSS('font-variation-settings', /"wdth" 115/);
  if (hasTouch) {
    // WebKit can finish the 160ms tap response before the driver polls the DOM.
    const tap = await glyph.evaluateHandle(el => {
      const widths: string[] = [];
      const observer = new MutationObserver(() => {
        widths.push(el.style.fontVariationSettings);
      });
      observer.observe(el, { attributes: true, attributeFilter: ['style'] });
      return { observer, widths };
    });
    await letter.tap();
    await expect.poll(() => tap.evaluate(({ widths }) => widths.join(' '))).toMatch(/"wdth" 9[0-5]/);
    await tap.evaluate(({ observer }) => observer.disconnect());
    await tap.dispose();
    await expect(glyph).not.toHaveAttribute('style');
    await expect(glyph).toHaveCSS('font-variation-settings', /"wdth" 115/);
  }
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(glyph).toHaveCSS('font-variation-settings', /"wght" 700/);
  await letter.hover();
  await expect(glyph).not.toHaveAttribute('style');
});

test('About and Playground use the shared inverse and regular lettering', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 740 });
  await page.goto('/settings/about');
  const name = page.locator('.about-identity-container [data-flex-text="inverse"]');
  await expect(name).toHaveText('That Josh Guy');
  await expect(name.locator('.flex-cell')).toHaveCount('ThatJoshGuy'.length);
  await page.evaluate(() => document.fonts.ready);
  const letter = name.locator('.flex-cell').nth(1);
  const glyph = letter.locator('.flex-glyph');
  await expect(glyph).toHaveCSS('font-variation-settings', /"wght" 700/);
  await letter.hover();
  await expect(glyph).toHaveCSS('font-variation-settings', /"wght" 3\d\d/);
  await expect(glyph).toHaveCSS('font-variation-settings', /"wdth" 12/);
  await expect(name.locator('.flex-glyph').last()).toHaveCSS('font-variation-settings', /"wght" 700/);
  const bounds = (await name.boundingBox())!;
  expect(bounds.x).toBeGreaterThanOrEqual(0);
  expect(bounds.x + bounds.width).toBeLessThanOrEqual(320);
  expect(bounds.height).toBeLessThan(64);
  await page.goto('/playground/animated-text');
  const lastWord = page.locator('[data-flex-text="normal"] .flex-word').last();
  await expect(lastWord).toHaveText('weight');
  await expect.poll(() => lastWord.evaluate(word => new Set(Array.from(word.children,
    letter => letter.getBoundingClientRect().top)).size)).toBe(1);
  const regular = page.locator('[data-flex-text="normal"] .flex-cell').first();
  await expect(regular.locator('.flex-glyph')).toHaveCSS('font-variation-settings', /"wght" 400/);
  await regular.hover();
  await expect(regular.locator('.flex-glyph')).toHaveCSS('font-variation-settings', /"wght" [78]\d\d/);
});

test('the SESL gallery hero uses the Home weight and width response', async ({ page }) => {
  await page.goto('/playground/animated-text');
  const hero = page.locator('.showcase-hero [data-condense][data-flex-text="inverse"]');
  const letter = hero.locator('.flex-cell').nth(2);
  const glyph = letter.locator('.flex-glyph');
  await expect(glyph).toHaveCSS('font-variation-settings', /"wdth" 115/);
  await letter.hover();
  await expect(glyph).toHaveCSS('font-variation-settings', /"wdth" 9[0-5]/);
  await expect(glyph).toHaveCSS('font-variation-settings', /"wght" [23]\d\d/);
});

test('inline link feedback keeps the paragraph stable and respects reduced motion', async ({ page }) => {
  await page.goto('/');
  const link = page.locator('.about-text a').first();
  await link.scrollIntoViewIfNeeded();
  await page.evaluate(() => document.fonts.ready);
  const height = () => link.evaluate(el => el.parentElement!.offsetHeight);
  const before = await height();
  await page.keyboard.press('Tab');
  await link.focus();
  await expect(link).toHaveCSS('font-variation-settings', /"GRAD" 60/);
  if (await page.evaluate(() => matchMedia('(hover: hover)').matches)) {
    await link.blur();
    await link.hover();
    await expect(link).toHaveCSS('font-variation-settings', /"wdth" 101.5/);
    expect(await height()).toBe(before);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await expect(link).toHaveCSS('font-variation-settings', /"wdth" 100/);
  }
});

test('essay quotes, captions and chart labels use the reader typography', async ({ page, context, baseURL }) => {
  await context.addCookies([{ name: 'ff-blog-content-edition', value: 'college', url: baseURL! }]);
  await page.goto('/blog/unit-12-essay');
  const quote = page.locator('.post-reader blockquote:visible').first();
  const caption = page.locator('.portable-image figcaption:visible').first();
  await expect(quote).toHaveCSS('font-style', 'normal');
  // Check every axis on the same rendered quote during streaming.
  await expect(quote).toHaveCSS('font-variation-settings', /(?=.*"ital" 0\.6)(?=.*"wdth" 110)(?=.*"opsz" 21)/);
  await expect(caption).toHaveCSS('font-weight', '430');
  await expect(caption).toHaveCSS('text-wrap-style', 'balance');

  const chart = page.locator('.rich-blog--chart:visible').first();
  await chart.scrollIntoViewIfNeeded();
  const tick = chart.locator('.recharts-cartesian-axis-tick-value').first();
  await expect(tick).toHaveCSS('font-variation-settings', /"opsz" 12/);
  await expect(tick).toHaveCSS('fill', await chart.locator('.rich-blog-axis-heading').first().evaluate(el => getComputedStyle(el).color));
  const card = chart.locator('.rich-blog-chart-card');
  await expect(card).toHaveCSS('border-top-width', '0px');
  await expect(chart.locator('.rich-blog-chart-header')).toHaveCSS('border-bottom-width', '0px');
  await expect(chart.locator('.rich-blog-chart-metrics')).toHaveCSS('border-top-width', '0px');
  await expect(chart.locator('.rich-blog-chart-metric').last()).toHaveCSS('border-left-width', '0px');
  await chart.evaluate(el => (el as HTMLElement).style.setProperty('--container-background', 'rgb(224, 230, 239)'));
  await expect(card).toHaveCSS('background-color', 'rgb(224, 230, 239)');
  const metric = chart.locator('.rich-blog-chart-metric').first();
  const value = metric.locator('strong');
  await expect(value).toHaveCSS('font-weight', '620');
  await expect(value).toHaveCSS('font-variation-settings', /"GRAD" 14/);
  await metric.click();
  await expect(value).toHaveCSS('font-variation-settings', /"GRAD" 0,/);
  expect(await card.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);

  await context.addCookies([{ name: 'ff-one-ui-sans-flex-effects-enabled', value: 'false', url: baseURL! }]);
  await page.reload();
  await expect(quote).toHaveCSS('font-style', 'italic');
  await expect(card).toHaveCSS('border-top-width', '0px');
  await expect(caption).toHaveCSS('font-weight', '400');
  await expect(value).toHaveCSS('font-weight', '700');
});

test('in-post search grades literal matches without changing article markup', async ({ page }) => {
  await page.goto('/blog/oneui-design-kit');
  await expect(page.locator('.flex-word-count > span').first()).toHaveCSS('animation-name', 'flex-word-wave');
  await expect(page.locator('.post-reader .body-text h2').first()).toHaveCSS('font-variation-settings', /"ROND" 32/);
  await page.locator('.mobile-search-fab').click();
  const input = page.getByRole('combobox', { name: 'Search in post' });
  // Focus starts on pointer down. The field rejoins the tab order after expansion.
  await expect(input).toHaveJSProperty('tabIndex', 0);
  await expect(input).toBeFocused();
  await expect.poll(() => input.evaluate(el => getComputedStyle(el, '::placeholder').fontVariationSettings)).toContain('"ROND" 55');
  await input.fill('design');
  await expect(page.locator('.post-search-results .flex-search-match').first()).toHaveCSS('font-variation-settings', /"GRAD" 70/);
  await expect(page.locator('.post-reader .body-text .flex-search-match')).toHaveCount(0);
  await expect(page.locator('.post-search-find-count > span')).toHaveCSS('animation-name', 'flex-count');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(page.locator('.post-search-find-count > span')).toHaveCSS('animation-name', 'none');
  await expect(page.locator('.flex-word-count > span').first()).toHaveCSS('animation-name', 'none');
});

test('glass gains grade over imagery and gives it back on plain backgrounds', async ({ page }) => {
  await page.goto('/contact');
  const label = page.locator('.mobile-nav-tab--active .mobile-nav-label');
  await expect(label).toHaveCSS('font-variation-settings', /"GRAD" 0,/);
  await page.evaluate(() => {
    const art = document.createElement('img');
    art.id = 'backdrop-test';
    art.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;object-fit:cover';
    art.src = '/images/projects/oneui-design-kit-cover-light.png';
    document.querySelector('#main-content')!.append(art);
  });
  await expect(label).toHaveCSS('font-variation-settings', /"GRAD" 4,/);
  await label.hover();
  await page.mouse.down();
  await expect(label).toHaveCSS('font-variation-settings', /"ROND" 15/);
  expect(await axes(label)).toContain('"GRAD" 4,');
  await expect(label).toHaveCSS('font-weight', '600');
  await page.mouse.move(10, 10);
  await page.mouse.up();
  await page.locator('#backdrop-test').evaluate(el => el.remove());
  await page.evaluate(() => window.dispatchEvent(new Event('scroll')));
  await expect(label).toHaveCSS('font-variation-settings', /"GRAD" 0,/);
  await expect(label).toHaveCSS('font-variation-settings', /"ROND" 0/);
});

test('keyboard presses and the active desktop outline respond to selection', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/playground/chip-group');
  const chip = page.getByRole('group', { name: 'Topics' }).getByRole('button', { name: 'All', exact: true });
  await expect(page.locator('.top-app-bar')).toHaveAttribute('data-layout-ready', 'true');
  await chip.focus();
  await page.keyboard.down('Space');
  await expect(chip).toHaveCSS('font-variation-settings', /"ROND" 55/);
  await page.keyboard.up('Space');
  await expect(chip).toHaveCSS('font-variation-settings', /"ROND" 0/);

  // Between 700 and 1029px the reader uses a floating outline, above that a sidebar.
  await page.setViewportSize({ width: 960, height: 800 });
  await page.goto('/blog/oneui-design-kit');
  // Pointer hover can open the outline over its own trigger before a click.
  await page.getByRole('button', { name: 'Table of contents', exact: true }).press('Enter');
  const active = page.locator('.post-outline-row[data-current] .post-outline-title');
  await expect(active).toHaveCSS('font-weight', '675');
  await expect(active).toHaveCSS('font-variation-settings', /"wdth" 108/);
  const first = await active.textContent();
  await page.evaluate(() => window.scrollTo({ top: document.body.scrollHeight, behavior: 'instant' }));
  await expect(active).not.toHaveText(first!);
  await expect(active).toHaveCSS('font-weight', '675');
  await expect(active).toHaveCSS('font-variation-settings', /"wdth" 108/);
});

test('essay outline uses width and weight to distinguish current, hovered and focused sections', async ({ page, context, baseURL }) => {
  await context.addCookies([{ name: 'ff-blog-content-edition', value: 'college', url: baseURL! }]);
  await page.setViewportSize({ width: 960, height: 860 });
  await page.goto('/blog/unit-12-essay');
  const trigger = page.locator('.post-outline-trigger');
  await trigger.press('Enter');
  const titles = page.locator('.post-outline-scroll > ol > li > .post-outline-row .post-outline-title');
  const active = titles.first();
  const next = titles.nth(1);
  await expect(active).toHaveCSS('font-weight', '675');
  await expect(active).toHaveCSS('font-variation-settings', /"wdth" 108/);
  await expect(next).toHaveCSS('font-weight', '425');
  await expect(next).toHaveCSS('font-variation-settings', /"wdth" 100/);
  await page.evaluate(() => document.fonts.ready);
  const heights = () => titles.evaluateAll(nodes => nodes.map(el => el.clientHeight));
  const resting = await heights();
  const expectEmphasis = async () => {
    await expect(next).toHaveCSS('font-weight', '550');
    await expect(next).toHaveCSS('font-variation-settings', /"wdth" 104/);
    await expect(active).toHaveCSS('color', await next.evaluate(el => getComputedStyle(el).color));
    expect(await heights()).toEqual(resting);
  };
  if (await page.evaluate(() => matchMedia('(hover: hover)').matches)) {
    await next.hover();
    await expectEmphasis();
    await page.mouse.move(0, 0);
    await expect(next).toHaveCSS('font-weight', '425');
  }
  await trigger.press('ArrowDown');
  await page.keyboard.press('ArrowDown');
  await expectEmphasis();
});

test('long toolbar titles with subtitles use ellipsis at their natural font width', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 740 });
  await page.goto('/playground/animated-text');
  const text = page.locator('.top-app-bar-title-text');
  await expect(text).toBeAttached();
  await page.evaluate(() => document.fonts.ready);
  await page.addStyleTag({ content: '.top-app-bar-title { max-width: 105px }' });
  await expect(text).toHaveCSS('font-variation-settings', /"wdth" 100/);
  await expect(text).toHaveCSS('text-overflow', 'ellipsis');
  await expect.poll(() => text.evaluate(el => el.scrollWidth > el.clientWidth)).toBe(true);
  await page.addStyleTag({ content: '.top-app-bar-title { max-width: none }' });
  await page.setViewportSize({ width: 1280, height: 800 });
  await expect.poll(() => text.evaluate(el => el.scrollWidth > el.clientWidth)).toBe(false);
  await expect(text).toHaveCSS('font-variation-settings', /"wdth" 100/);
});

test('the font playground preserves edits, applies OpenType and copies the preview CSS', async ({ page }) => {
  await page.route(/\/fonts\/(?:flex-(?:western|extended)-[a-f0-9]+|OneUISansFlex-(?:Latin|VF))\.woff2/, route => route.fulfill({
    path: 'public/fonts/oneuisans-subset.woff2', contentType: 'font/woff2',
  }));
  await page.goto('/playground/type-lab');
  const card = page.getByRole('group', { name: 'One UI Sans Flex', exact: true });
  const choose = async (name: string, label = 'Specimen') => {
    await card.getByRole('button', { name: label, exact: true }).click();
    await page.getByRole('menuitemradio', { name, exact: true }).click();
  };
  const sample = card.getByLabel('Sample text', { exact: true });
  await sample.click();
  await sample.selectText();
  await page.keyboard.insertText('My own text');
  await expect(sample).toHaveValue('My own text');
  await choose('Wide curves');
  await expect(sample).toHaveValue('Open a new\nwindow ·');
  await expect(card.getByLabel('Small text sample')).toHaveValue('1234567890');
  await choose('Followers');
  await expect(sample).toHaveValue('Followers +68\nacges 23569');
  await choose('6 and 9');
  await card.getByRole('button', { name: 'Rounded Black', exact: true }).click();
  await expect(sample).toHaveValue('69');
  await expect(card.getByLabel('Small text sample')).toHaveValue('Followers +68 · 6969 · 09:46');
  await choose('Interface symbols');
  await expect(sample).toHaveValue('← → ↔ ✓ ✗\n★ ☆ ♥ ⋯');
  await choose('Spacing and pairs');
  await expect(sample).toHaveValue('Œuvre · Æsir\n§ 12');
  await expect(card.getByLabel('Small text sample')).toHaveValue('1 234 · 1\u00a0234 · 1\u202f234');
  await choose('Fraction lengths');
  await expect(sample).toHaveValue('1/32  3/32\n1/1000');
  await card.getByRole('button', { name: 'Reset axes' }).click();
  await choose('Width comparison');
  await expect(sample).toHaveValue('One UI Sans');
  await expect(card.getByLabel('Small text sample')).toHaveValue('oae sg 0689 · minimum wavy');
  await choose('Greek and Cyrillic');
  await expect(sample).toHaveValue('Θα ρσ φθ\nФ б в ю Л');
  await choose('Fractions and powers');
  await expect(sample).toHaveValue('½ 3/16 x² H₂O');
  await choose('Accents');
  await expect(sample).toHaveValue('ffȉ ffǐ ffĭ ffĩ ffī');
  await choose('Ligature pairs');
  await expect(sample).toHaveValue('office · oﬃce');
  await choose('Punctuation');
  await expect(sample).toHaveValue('«loď» · «cieľ»');
  await choose('Stacked marks');
  await expect(sample).toHaveValue('Ắ Ẵ Ể Ễ Ổ Ỗ');
  await choose('Identifiers');
  await expect(sample).toHaveValue('Il1 · O0');
  await choose('OpenType');
  await card.getByText('OpenType features').click();
  await choose('Old-style', 'Figures');
  await choose('Tabular', 'Spacing');
  for (const name of ['Fractions', 'Small caps', 'Ligatures', 'Caps punctuation']) {
    await card.getByRole('button', { name, exact: true }).click();
  }
  await expect(sample).toHaveCSS('font-feature-settings', /"liga" (0|off)/);
  for (const [label, tag] of [['Slashed zero', 'zero'], ['Distinct I, l, 1', 'ss01']]) {
    const toggle = card.getByRole('button', { name: label, exact: true });
    await expect(toggle).toHaveAttribute('aria-pressed', 'false');
    await toggle.click();
    await expect(toggle).toHaveAttribute('aria-pressed', 'true');
    await expect(sample).toHaveCSS('font-feature-settings', new RegExp('"' + tag + '"'));
  }
  await choose('Interface');
  await expect(card.getByText('09:41')).toBeVisible();
  await expect(card.getByText('09:41')).toHaveCSS('font-feature-settings', /"tnum"/);
  await card.getByLabel('Automatic optical size').check();
  await expect(card.getByText('09:41')).toHaveCSS('font-optical-sizing', 'auto');
  await page.evaluate(() => Object.defineProperty(navigator, 'clipboard', { value: undefined }));
  await card.getByRole('button', { name: 'Copy CSS' }).click();
  const css = card.locator('code');
  for (const setting of ['"zero" 1', '"ss01" 1', '"onum" 1', '"tnum" 1', '"smcp" 1', '"frac" 1', '"case" 1', '"liga" 0']) {
    await expect(css).toContainText(setting);
  }
  await expect(css).not.toContainText('"opsz"');
  await card.getByRole('button', { name: 'Play presets' }).click();
  await expect(card.getByRole('slider', { name: 'Weight' })).toHaveValue('100');
  await expect(card.getByRole('slider', { name: 'Weight' })).toHaveValue('900');
  await card.getByRole('button', { name: 'Pause', exact: true }).click();
  await choose('Spacing');
  await expect(sample).toHaveValue('My own text');
  await card.getByRole('slider', { name: 'Grade' }).press('ArrowLeft');
  await expect(sample).toHaveCSS('font-variation-settings', /"GRAD" 74.5/);
  for (const width of [320, 390, 1280]) {
    await page.setViewportSize({ width, height: 850 });
    expect(await card.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
  }
});
