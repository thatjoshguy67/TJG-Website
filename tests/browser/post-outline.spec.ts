import { test, expect, type Page } from '@playwright/test';
import { build } from 'esbuild';
import fs from 'node:fs';
import path from 'node:path';

let script: string, styles: string;
test.beforeAll(async () => {
  const bundle = await build({ entryPoints: ['tests/browser/fixtures/post-outline.tsx'], bundle: true, write: false, outdir: 'outline-fixture', jsx: 'automatic', platform: 'browser',
    define: { 'process.env.NODE_ENV': '"production"' }, alias: { 'next/navigation': path.resolve('tests/browser/fixtures/navigation.ts') }, loader: { '.woff': 'dataurl', '.woff2': 'dataurl', '.ttf': 'dataurl' } });
  script = bundle.outputFiles.find(file => file.path.endsWith('.js'))!.text;
  styles = bundle.outputFiles.find(file => file.path.endsWith('.css'))?.text || '';
});
async function fixture(page: Page, query = '', theme = 'dark') {
  await page.route('https://outline.test/**', route => route.fulfill({ contentType: 'text/html', body: '<!doctype html><html data-theme="dark" data-sesl-redesign><meta name="viewport" content="width=device-width, initial-scale=1"><body class="nav-collapsed"><div id="fixture"></div></body></html>' }));
  await page.route('https://outline.test/fonts/oneuisans-subset.woff2', route =>
    route.fulfill({ path: 'public/fonts/oneuisans-subset.woff2', contentType: 'font/woff2' }));
  await page.goto(`https://outline.test/article${query}`);
  await page.evaluate(value => localStorage.setItem('theme', value), theme);
  for (const file of ['app/styles/shared.css', 'app/globals.css', 'app/styles/sesl-tokens.css', 'app/styles/sesl-typography.css', 'app/styles/ui.css', 'app/styles/sesl-skin.css', 'app/blog/blog.css']) await page.addStyleTag({ content: fs.readFileSync(file, 'utf8').replace(/@import[^;]+;/g, '') });
  await page.addStyleTag({ content: styles + `body{margin:0;background:var(--background);color:var(--primary);font-family:'One UI Sans',sans-serif}` });
  await page.evaluate(() => Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async (value: string) => { (window as unknown as { copied: string }).copied = value; } } }));
  await page.addScriptTag({ content: script });
  await expect(page.getByRole('heading', { name: 'Outline test' })).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
}

test.describe('unfolded phone', () => {
  test.use({ viewport: { width: 934, height: 568 }, deviceScaleFactor: 2.14, hasTouch: true, isMobile: true });

  test('outline labels use the downloaded article font', async ({ page, browserName }) => {
    test.skip(browserName !== 'chromium', 'Font inspection requires Chromium.');
    await fixture(page, '?long');
    await page.getByRole('button', { name: 'Table of contents', exact: true }).tap();
    await expect(page.locator('.post-outline-title').first()).toBeVisible();
    await page.evaluate(() => document.fonts.ready);

    // A matching CSS family string can still end up using a system fallback.
    const session = await page.context().newCDPSession(page);
    await session.send('DOM.enable');
    await session.send('CSS.enable');
    const { root } = await session.send('DOM.getDocument');
    const fontsFor = async (selector: string) => {
      const { nodeId } = await session.send('DOM.querySelector', { nodeId: root.nodeId, selector });
      const { fonts } = await session.send('CSS.getPlatformFontsForNode', { nodeId });
      return fonts.map(({ familyName, isCustomFont }) => ({ familyName, isCustomFont }));
    };
    const article = await fontsFor('.body-text p');
    expect(article).toEqual([{ familyName: expect.stringMatching(/One UI Sans/i), isCustomFont: true }]);
    expect(await fontsFor('.post-outline-row[data-current] .post-outline-title')).toEqual(article);
    expect(await fontsFor('.post-outline-row:not([data-current]) .post-outline-title')).toEqual(article);
  });
});

test('compact rail opens on hover, indents nested headings and excludes block labels', async ({ page }) => {
  await page.setViewportSize({ width: 1000, height: 900 }); await fixture(page);
  const trigger = page.getByRole('button', { name: 'Table of contents', exact: true }), nav = page.getByRole('navigation', { name: 'Table of contents' });
  await expect(trigger).toBeVisible(); await expect(nav).toHaveCount(0);
  const rail = (await trigger.boundingBox())!; expect(rail.y + rail.height / 2).toBeCloseTo(450, 0);
  await expect(trigger.locator('[data-current=true]')).toHaveCSS('width', '16px');
  await expect(trigger.locator('[data-current=true]')).toHaveCSS('height', '3px');
  await expect(trigger.locator('[data-current=true]')).toHaveCSS('border-radius', '999px');
  await trigger.hover(); await expect(nav).toBeVisible();
  const disclosure = nav.getByRole('button', { name: 'Collapse First section' });
  const chevron = disclosure.locator('path');
  await expect(chevron).toHaveCSS('stroke-width', '2px');
  await expect(chevron).toHaveCSS('stroke-linecap', 'round');
  await expect(trigger).toHaveCSS('opacity', '0');
  await expect(nav.getByRole('link')).toHaveCount(21);
  await expect(nav.getByRole('link', { name: 'First section', exact: true })).toHaveAttribute('aria-current', 'location');
  await expect(nav.getByRole('link', { name: /Table label|Embedded label|Hidden heading/ })).toHaveCount(0);
  const bounds = (await nav.boundingBox())!; expect(bounds.y + bounds.height).toBeLessThanOrEqual(900);
  expect(bounds.width).toBe(248); expect(bounds.y + bounds.height / 2).toBeCloseTo(450, 0);
  const first = nav.getByRole('link', { name: 'First section', exact: true });
  const detail = nav.getByRole('link', { name: 'Detail', exact: true });
  const firstBox = (await first.boundingBox())!, detailBox = (await detail.boundingBox())!;
  expect(detailBox.x).toBe(firstBox.x);
  expect(detailBox.y - firstBox.y - firstBox.height).toBe(2);
  await expect(first).toHaveCSS('font-weight', '600');
  await expect(first).toHaveCSS('height', '32px');
  await expect(detail).toHaveCSS('font-weight', '400');
  await expect(detail).not.toHaveCSS('color', await first.evaluate(el => getComputedStyle(el).color));
  const titleX = async (name: string) => (await nav.getByRole('link', { name, exact: true }).locator('.post-outline-title').boundingBox())!.x;
  expect(await titleX('Detail') - await titleX('First section')).toBe(12);
  expect(await titleX('Later section 0')).toBe(await titleX('First section'));
  await disclosure.hover();
  await expect(disclosure).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
  await expect(nav.locator('li').first()).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
  await expect(first).toHaveCSS('color', await first.evaluate(element => { const sample = document.createElement('span'); sample.style.color = 'var(--primary)'; element.append(sample); const color = getComputedStyle(sample).color; sample.remove(); return color; }));
  await nav.getByRole('button', { name: 'Collapse First section' }).click(); await expect(nav.getByRole('link', { name: 'Detail', exact: true })).toHaveCount(0);
  await nav.getByRole('button', { name: 'Expand First section' }).click(); await expect(nav.getByRole('link', { name: 'Detail', exact: true })).toBeVisible();
  await page.getByRole('heading', { name: 'Outline test' }).click(); await trigger.hover();
  await expect(trigger).toHaveCSS('opacity', '0'); await expect(nav).toHaveCSS('opacity', '1');
  await expect(nav).toHaveCSS('border-radius', '20px');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.screenshot({ path: 'test-results/post-outline-desktop.png' });
  await page.mouse.move(300, 300); await expect(nav).toHaveCount(0);
});

test('the outline stays inside a small desktop viewport in light mode', async ({ page }) => {
  await page.setViewportSize({ width: 700, height: 600 }); await fixture(page, '', 'light');
  await page.getByRole('button', { name: 'Table of contents', exact: true }).focus();
  const nav = page.getByRole('navigation', { name: 'Table of contents' });
  await expect(nav).toBeVisible();
  const bounds = (await nav.boundingBox())!;
  expect(bounds.x).toBeGreaterThan(0); expect(bounds.y + bounds.height).toBeLessThanOrEqual(600);
  await page.keyboard.press('ArrowDown'); await expect(nav.getByRole('link', { name: 'First section', exact: true })).toBeFocused(); await page.keyboard.press('End');
  await expect(nav.getByRole('link', { name: 'Later section 17', exact: true })).toBeFocused();
  expect(await page.evaluate(() => scrollY)).toBe(0);
  await expect(nav).not.toHaveCSS('backdrop-filter', 'none');
});

test('long headings stay compact and the panel shares the search glass and rim', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' }); await page.setViewportSize({ width: 1024, height: 900 }); await fixture(page, '?long');
  await page.evaluate(() => window.scrollTo({ top: document.getElementById('risks')!.getBoundingClientRect().top + scrollY - 104, behavior: 'instant' }));
  await page.getByRole('button', { name: 'Table of contents', exact: true }).hover();
  const nav = page.getByRole('navigation', { name: 'Table of contents' });
  const current = nav.getByRole('link', { name: 'What risks and consequences does Generative AI have on the games industry?', exact: true });
  await expect(current).toHaveAttribute('aria-current', 'location');
  await expect(current).toHaveAttribute('title', 'What risks and consequences does Generative AI have on the games industry?');
  const row = current.locator('..'); expect((await row.boundingBox())!.height).toBeLessThanOrEqual(54);
  const label = current.locator('.post-outline-title');
  expect(await label.evaluate(element => element.clientHeight <= parseFloat(getComputedStyle(element).lineHeight) * 2 + 1)).toBe(true);
  await expect(current).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
  await expect(row).not.toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
  await expect(nav).toHaveCSS('backdrop-filter', await page.getByTestId('search-material').evaluate(element => getComputedStyle(element).backdropFilter));
  await expect(nav).not.toHaveCSS('backdrop-filter', 'none');
  expect(await nav.evaluate(element => getComputedStyle(element, '::after').backgroundImage)).toContain('linear-gradient');
  await page.screenshot({ path: 'test-results/post-outline-long-headings.png' });
  await page.locator('html').evaluate(element => element.setAttribute('data-progressive-blur', 'false'));
  await expect(nav).toHaveCSS('backdrop-filter', 'none');
  await expect(nav).not.toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
});

test('section jumps update anchors, clear the toolbar, focus the heading and track scrolling', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' }); await page.setViewportSize({ width: 1024, height: 900 }); await fixture(page);
  await page.getByRole('button', { name: 'Table of contents', exact: true }).hover();
  await page.getByRole('link', { name: 'Later section 8', exact: true }).evaluate(link => link.addEventListener('click', () => {
    setTimeout(() => { const media = document.createElement('div'); media.style.height = '240px'; media.dataset.lateMedia = 'true'; document.getElementById('later-8')!.before(media); }, 80);
  }, { once: true }));
  await page.getByRole('navigation', { name: 'Table of contents' }).getByRole('link', { name: 'Later section 8', exact: true }).click();
  await expect(page).toHaveURL(/#later-8$/); await expect(page.locator('#later-8')).toBeFocused();
  await expect(page.getByRole('navigation', { name: 'Table of contents' })).toHaveCount(0);
  await expect(page.locator('[data-late-media]')).toHaveCount(1);
  await expect.poll(() => page.locator('#later-8').evaluate(element => Math.round(element.getBoundingClientRect().top))).toBe(104);
  // User scrolling takes over immediately from the brief layout-settling guard.
  await page.mouse.wheel(0, 40);
  await page.evaluate(() => window.scrollTo({ top: document.getElementById('later-9')!.getBoundingClientRect().top + scrollY - 104, behavior: 'instant' }));
  await page.getByRole('button', { name: 'Table of contents', exact: true }).hover();
  await expect(page.getByRole('link', { name: 'Later section 9', exact: true })).toHaveAttribute('aria-current', 'location');
  const marker = page.locator('.post-outline-markers [data-current=true]');
  expect(await marker.evaluate(element => { const bounds = element.getBoundingClientRect(), parent = element.parentElement!.getBoundingClientRect(); return bounds.top >= parent.top && bounds.bottom <= parent.bottom; })).toBe(true);
});

test('the hidden rail cannot intercept a disclosure at the right edge', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.setViewportSize({ width: 1024, height: 900 });
  await fixture(page, '?long');
  const trigger = page.getByRole('button', { name: 'Table of contents', exact: true });
  const rail = (await trigger.boundingBox())!;
  await trigger.hover();
  const toggle = page.getByRole('button', { name: /^(Expand|Collapse) What risks/ });
  await expect(toggle).toBeVisible();
  for (const expanded of [true, false]) {
    const box = (await toggle.boundingBox())!;
    const x = box.x + box.width / 2, y = box.y + box.height / 2;
    expect(x).toBeGreaterThan(rail.x);
    expect(x).toBeLessThan(rail.x + rail.width);
    expect(Math.abs(y - rail.y - rail.height / 2)).toBeLessThan(rail.height / 2);
    await page.mouse.click(x, y);
    await expect(toggle).toHaveAttribute('aria-expanded', String(expanded));
  }
  await page.keyboard.press('Escape');
  await expect(trigger).toHaveCSS('pointer-events', 'auto');
});

test('keyboard opening, Escape, outside dismissal and dynamic article views work', async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 900 }); await fixture(page);
  const trigger = page.getByRole('button', { name: 'Table of contents', exact: true }), nav = page.getByRole('navigation', { name: 'Table of contents' });
  await trigger.focus(); await expect(nav).toBeVisible(); await page.keyboard.press('ArrowDown');
  await expect(nav.getByRole('link', { name: 'First section', exact: true })).toBeFocused();
  await page.keyboard.press('End'); await expect(nav.getByRole('link', { name: 'Later section 17', exact: true })).toBeFocused();
  await page.keyboard.press('Escape'); await expect(trigger).toBeFocused(); await expect(nav).toHaveCount(0);
  await trigger.click(); await expect(nav).toBeVisible(); await page.getByRole('heading', { name: 'Outline test' }).click(); await expect(nav).toHaveCount(0);
  await page.getByRole('button', { name: 'Toggle combined view' }).click(); await expect(trigger).toHaveCount(0);
  await page.getByRole('button', { name: 'Toggle combined view' }).click(); await expect(trigger).toBeVisible();
});

test('the outline is absent on mobile and posts with only one heading', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 }); await fixture(page);
  await expect(page.locator('.post-outline')).toHaveCount(0);
  await expect(page.locator('.main-content')).toHaveCSS('padding-right', '20px');
  await page.setViewportSize({ width: 1024, height: 900 }); await expect(page.locator('.post-outline')).toBeVisible();
  await page.locator('.post-outline-trigger').click();
  await page.mouse.move(200, 100);
  await page.setViewportSize({ width: 699, height: 900 }); await expect(page.locator('.post-outline')).toHaveCount(0);
  await page.setViewportSize({ width: 1024, height: 900 }); await expect(page.getByRole('navigation', { name: 'Table of contents' })).toHaveCount(0);
  await fixture(page, '?single'); await expect(page.locator('.post-outline')).toHaveCount(0);
});

test('the hero keeps the full page width while the body leaves room for the rail', async ({ page }) => {
  for (const width of [390, 1024]) {
    await page.setViewportSize({ width, height: 900 }); await fixture(page);
    const sizes = await page.locator('.main-content').evaluate(main => {
      const style = getComputedStyle(main), rect = main.getBoundingClientRect();
      return { available: rect.width - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight), hero: main.querySelector('.post-hero-card')!.getBoundingClientRect().width, body: main.querySelector('.post-reading-content')!.getBoundingClientRect().width };
    });
    expect(sizes.hero).toBeCloseTo(sizes.available, 0);
    expect(sizes.body).toBeCloseTo(sizes.hero - (width >= 700 ? 54 : 0), 0);
  }
});

test('heading copy controls appear on hover or focus and preserve the article URL', async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 900 }); await fixture(page, '?edition=beta');
  const heading = page.locator('#first'), copy = page.getByRole('button', { name: 'Copy link to First section', exact: true });
  await expect(copy).toHaveCSS('opacity', '0'); await heading.hover(); await expect(copy).toHaveCSS('opacity', '1');
  const gap = await copy.evaluate(button => {
    const text = document.createRange();
    text.selectNodeContents(button.parentElement!);
    text.setEndBefore(button);
    return button.getBoundingClientRect().left - Array.from(text.getClientRects()).at(-1)!.right;
  });
  expect(gap).toBeCloseTo(8, 0);
  await copy.click();
  await expect.poll(() => page.evaluate(() => (window as unknown as { copied: string }).copied)).toBe('https://outline.test/article?edition=beta#first');
  await expect(page.getByRole('status').filter({ hasText: 'Heading link copied' })).toBeVisible();
  await expect(page).toHaveURL('https://outline.test/article?edition=beta');
  await page.mouse.move(10, 10); await copy.focus(); await expect(copy).toHaveCSS('opacity', '1');
});

test('Studio and Admin actions follow developer mode changes', async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 900 }); await fixture(page);
  const more = page.getByRole('button', { name: 'More post options' });
  await more.click(); await expect(page.getByRole('menuitem', { name: /^Open in/ })).toHaveCount(0);
  await page.keyboard.press('Escape');
  await page.evaluate(() => { localStorage.setItem('developer-options-enabled', 'true'); dispatchEvent(new Event('developer-options-changed')); });
  await more.click();
  await expect(page.getByRole('menuitem', { name: 'Open in Sanity Studio' })).toHaveAttribute('href', 'https://studio.tjg.gg/intent/edit/id=post-test-123;type=post');
  await expect(page.getByRole('menuitem', { name: 'Open in TJG Admin' })).toHaveAttribute('href', 'https://admin.tjg.gg/content/posts/post-test-123');
  await expect(page.getByRole('menuitem', { name: 'Edit', exact: true })).toHaveCount(0);
  await page.evaluate(() => { localStorage.setItem('developer-options-enabled', 'false'); dispatchEvent(new Event('developer-options-changed')); });
  await expect(page.getByRole('menuitem', { name: /^Open in/ })).toHaveCount(0);
});

test('wide reader keeps the contents sticky and follows citations without losing the reading position', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await fixture(page, '?notes');
  const sidebar = page.locator('.reader-sidebar');
  await expect(sidebar.getByRole('link', { name: 'First section' })).toBeVisible();
  await expect(page.locator('.post-outline-trigger')).toHaveCount(0);
  await expect(page.locator('.post-reading-content')).toHaveCSS('width', '760px');
  const citation = page.locator('a[href="#note-1"]');
  await citation.click();
  await expect(sidebar.locator('[data-selected]')).toHaveText('Example note');
  await expect(page).not.toHaveURL(/#note-1/);
  await sidebar.getByRole('button', { name: 'On this page' }).click();
  await expect(sidebar.getByRole('navigation')).toBeHidden();
  await sidebar.getByRole('button', { name: 'On this page' }).click();
  await sidebar.getByRole('link', { name: 'Later section 10', exact: true }).click();
  await expect(sidebar.locator('[aria-current=location]')).toHaveText('Later section 10');
  await expect.poll(() => page.locator("#later-10").evaluate(el => Math.round(el.getBoundingClientRect().top))).toBe(104);
  expect((await sidebar.boundingBox())!.y).toBeCloseTo(112, 0);
  await page.setViewportSize({ width: 934, height: 768 });
  await expect(sidebar).toHaveCount(0);
  await expect(page.locator('.post-outline-trigger')).toBeVisible();
  await citation.click();
  await expect(page).toHaveURL(/#note-1$/);
});

test('wide sidebar mirrors wrapped references, stops at the next heading and leaves the article intact', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await fixture(page);
  const sources = page.locator('.reader-sources');
  await expect(sources).toHaveCount(0);
  await page.locator('.body-text').evaluate(body => body.insertAdjacentHTML('beforeend',
    '<div><h2>References:</h2></div><div><p><em>First work</em></p><ul><li>Second work</li></ul></div><h2>Appendix</h2><p>Excluded material</p>'));
  await sources.getByRole('button').click();
  await expect(sources.locator('li')).toHaveText(['First work', 'Second work']);
  await expect(page.locator('.body-text em')).toHaveText('First work');
  expect(await page.locator('.reader-sidebar [aria-current=location]').evaluate(link => getComputedStyle(link, '::before').content)).toBe('none');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const seconds = await page.locator('.reader-branch').first().evaluate(el => parseFloat(getComputedStyle(el).transitionDuration));
  expect(seconds).toBeLessThan(0.001);
});

test('reader previews one media row only when it fits and keeps resources separate from citations', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 760 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await fixture(page, '?single');
  await page.locator('.body-text').evaluate(body => {
    body.insertAdjacentHTML('beforeend', '<h2 class="content-heading-h1">Examples</h2>' +
      '<a href="https://example.org/guide">Guide</a><a href="https://example.org/guide">Again</a>' +
      '<a href="/handout.pdf">Download</a><a href="#first">Return</a>' +
      '<figure class="wp-block-gallery has-nested-images columns-3 is-cropped">' +
      [1,2,3].map(n => `<figure class="wp-block-image"><img alt="Photo ${n}" width="100" height="${n * 50}" src="data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\'/%3E"></figure>`).join('') +
      '</figure><img alt="Photo 4"><h2>Bibliography</h2><p><a href="https://example.org/book">Book</a></p>');
  });
  const side = page.locator('.reader-sidebar');
  const media = side.getByRole('button', { name: 'Media 4' });
  const links = side.getByRole('button', { name: 'Resources 2' });
  await expect(links).toHaveAttribute('aria-expanded', 'false');
  await expect(side.getByRole('button', { name: 'Bibliography 1' })).toHaveAttribute('aria-expanded', 'false');
  await expect(side.locator('.reader-thumbnails button')).toHaveCount(3);
  await page.setViewportSize({ width: 1440, height: 490 });
  await expect(media).toHaveAttribute('aria-expanded', 'false');
  await page.setViewportSize({ width: 1440, height: 760 });
  await side.getByRole('button', { name: 'Show all images' }).click();
  await expect(side.locator('[data-reader-image]')).toHaveCount(4);
  await media.click();
  await links.click();
  await expect(side.locator('.reader-resource-label')).toHaveText(['Guideexample.org', 'Downloadoutline.test']);
  await links.click();
  await expect(media).toHaveAttribute('aria-expanded', 'false');
  const photos = page.locator('.wp-block-gallery img');
  const boxes = await photos.evaluateAll(items => items.map(item => item.getBoundingClientRect()));
  expect(boxes[0].bottom).toBeCloseTo(boxes[1].bottom, 0);
  expect(boxes[1].left - boxes[0].right).toBeCloseTo(8, 0);
  await expect(photos.first()).toHaveCSS('border-radius', '16px');
  await page.setViewportSize({ width: 390, height: 850 });
  await expect(side).toHaveCount(0);
  await expect.poll(async () => (await photos.first().boundingBox())!.width / (await photos.last().boundingBox())!.width).toBeGreaterThan(2);
});
