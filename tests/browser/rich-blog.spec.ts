import { test, expect, type Page } from '@playwright/test';
import { build } from 'esbuild';
import fs from 'node:fs';
import path from 'node:path';

let script: string, css: string;
const adminRoot = process.env.RICH_BLOG_ADMIN_ROOT || path.resolve('../TJG-Admin');
const hasAdmin = fs.existsSync(path.join(adminRoot, 'node_modules/@tiptap/core/package.json'));
test.beforeAll(async () => {
  const bundle = await build({ entryPoints: ['tests/browser/fixtures/rich-blog.tsx'], bundle: true, write: false, outdir: 'rich-blog-fixture', jsx: 'automatic', platform: 'browser',
    define: { 'process.env.NODE_ENV': '"production"', 'process.env.NEXT_PUBLIC_SANITY_PROJECT_ID': '"test123"', 'process.env.NEXT_PUBLIC_SANITY_DATASET': '"production"' }, loader: { '.woff': 'dataurl', '.woff2': 'dataurl', '.ttf': 'dataurl' },
    alias: { 'next/image': path.resolve('tests/browser/fixtures/image.tsx'), 'next/link': path.resolve('tests/browser/fixtures/link.tsx'), 'next/navigation': path.resolve('tests/browser/fixtures/navigation.ts'), 'next/dynamic': path.resolve('tests/browser/fixtures/dynamic.tsx'), 'tjg-admin-body-editor': hasAdmin ? path.join(adminRoot, 'src/components/body-editor.tsx') : path.resolve('tests/browser/fixtures/admin-editor-unavailable.tsx'), '@': path.join(adminRoot, 'src'), react: path.resolve('node_modules/react'), 'react-dom': path.resolve('node_modules/react-dom') },
  });
  script = bundle.outputFiles.find(file => file.path.endsWith('.js'))!.text;
  css = bundle.outputFiles.find(file => file.path.endsWith('.css'))!.text;
});
async function fixture(page: Page, mode = 'reader', theme = 'light') {
  await page.route('https://rich-blog.test/**', route => route.fulfill({ contentType: 'text/html', body: `<!doctype html><html data-theme="${theme}" data-sesl-redesign><head><meta name="viewport" content="width=device-width,initial-scale=1"><title>Rich blog test</title></head><body><div id="fixture"></div></body></html>` }));
  await page.route('https://rich-blog.test/fonts/**', route => {
    const filename = path.basename(new URL(route.request().url()).pathname);
    return ['oneuisans-subset.woff2', 'oneuisans.ttf'].includes(filename) ? route.fulfill({ contentType: filename.endsWith('woff2') ? 'font/woff2' : 'font/ttf', body: fs.readFileSync(path.join('public/fonts', filename)) }) : route.abort();
  });
  await page.route('https://cdn.sanity.io/images/**', route => route.fulfill({ contentType: 'image/svg+xml', body: `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="800"><rect width="1200" height="800" fill="${route.request().url().includes('before') ? '#6385af' : '#387aff'}"/><rect x="100" y="100" width="1000" height="600" rx="70" fill="#fcfcff"/><circle cx="260" cy="270" r="70" fill="#387aff"/></svg>` }));
  await page.goto(`https://rich-blog.test/${mode}`);
  for (const file of ['app/styles/shared.css', 'app/globals.css', 'app/styles/sesl-tokens.css', 'app/styles/sesl-typography.css', 'app/styles/ui.css', 'app/blog/blog.css']) await page.addStyleTag({ content: fs.readFileSync(file, 'utf8').replace(/@import[^;]+;/g, '') });
  await page.addStyleTag({ content: css + '\nhtml{background:var(--sesl-sys-background);color:var(--sesl-text2);font-family:system-ui}body{margin:0}.admin-tab-panel:not(.admin-tab-panel--active){display:none}.admin-body-toolbar{display:flex;gap:8px;flex-wrap:wrap}.admin-tiptap-content{min-height:80px}' });
  await page.addScriptTag({ content: script });
  if (mode !== 'accordion-site') await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
}

for (const width of [390, 1440]) for (const theme of ['light', 'dark']) {
  test(`reader shadcn controls and SESL colours at ${width}px in ${theme}`, async ({ page }) => {
    await page.setViewportSize({ width, height: 1100 }); await fixture(page, 'reader', theme);
    const compare = page.locator('[data-rich-block="imageComparison"]');
    const range = compare.getByRole('slider');
    await range.focus(); await page.keyboard.press('ArrowRight'); await expect(range).toHaveAttribute('aria-valuenow', '51');
    const viewport = compare.locator('.rich-blog-compare'), rect = (await viewport.boundingBox())!;
    const knob = (await range.boundingBox())!;
    expect(knob.y).toBeGreaterThan(rect.y); expect(knob.y + knob.height).toBeLessThan(rect.y + rect.height);
    await page.mouse.move(knob.x + knob.width / 2, knob.y + knob.height / 2); await page.mouse.down(); await page.mouse.move(rect.x + rect.width * .8, rect.y + rect.height / 2); await page.mouse.up();
    expect(Number(await range.getAttribute('aria-valuenow'))).toBeGreaterThan(75);
    await range.focus(); await page.keyboard.press('Home'); await expect(range).toHaveAttribute('aria-valuenow', '0');
    await page.keyboard.press('End'); await expect(range).toHaveAttribute('aria-valuenow', '100');
    await expect(compare.locator('[data-slot=card]')).toHaveCount(0);
    await expect(compare.locator('.rich-blog-compare-range')).toHaveCount(0);
    const captionColour = await compare.locator('figcaption').evaluate(element => { const sample = document.createElement('span'); sample.style.color = 'var(--muted-foreground)'; element.append(sample); const colour = getComputedStyle(sample).color; sample.remove(); return colour; });
    await expect(compare.locator('figcaption')).toHaveCSS('color', captionColour);
    await expect(compare.locator('figcaption')).toHaveCSS('text-align', 'center');
    expect((await compare.locator('figcaption').boundingBox())!.width).toBeLessThanOrEqual((await compare.boundingBox())!.width - 20);
    await expect(range).toHaveCSS('touch-action', 'none');
    await expect(viewport).toHaveCSS('border-radius', '28px');
    expect((await range.boundingBox())!.height).toBeGreaterThan((await range.boundingBox())!.width);
    const chart = page.locator('[data-rich-block="chart"]');
    await chart.getByRole('button', { name: 'Before', exact: true }).click(); await expect(chart.getByRole('button', { name: 'Before', exact: true })).toHaveAttribute('aria-pressed', 'false');
    await expect(chart.getByText('View data', { exact: true })).toHaveCount(0); await expect(chart.getByText(/^Source:/)).toHaveCount(0); await expect(chart.getByRole('table')).toHaveCount(0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    expect((await chart.locator('.recharts-surface').boundingBox())!.width).toBeGreaterThan(250);
    await expect(chart.locator('.recharts-area-curve')).toHaveCount(1);
    await expect(page.getByRole('button', { name: /Load interactive|Close interactive|Fullscreen/ })).toHaveCount(0);
    await expect(chart.locator('.recharts-area-curve')).toHaveAttribute('stroke', /^url\(#chart-/);
    await expect(chart.locator('linearGradient[id$="-fill-1"] stop').first()).toHaveCSS('stop-color', 'rgb(230, 91, 23)');
    await expect(chart.locator('linearGradient[id$="-fill-1"] stop').last()).toHaveCSS('stop-color', 'rgb(243, 166, 128)');
    await expect(chart.locator('.recharts-area-area')).toHaveAttribute('fill', /^url\(#chart-/);
    await page.screenshot({ path: `test-results/rich-blog-${theme}-${width}.png`, fullPage: true });
  });
}

test('interactive code stays isolated, respects theme changes, and has a print fallback', async ({ page }) => {
  await fixture(page);
  await page.locator('.rich-blog-interactive').scrollIntoViewIfNeeded();
  await expect(page.locator('iframe')).toHaveCount(1);
  await expect(page.getByRole('button', { name: /Load interactive|Close interactive|Fullscreen/ })).toHaveCount(0);
  await expect(page.locator('iframe')).toHaveCSS('border-width', '0px');
  const frame = page.frameLocator('iframe');
  await expect(frame.getByText('Isolated', { exact: true })).toBeVisible();
  await expect(page.locator('body')).not.toHaveAttribute('data-escaped');
  await expect(frame.locator('body')).toHaveAttribute('data-network', 'blocked');
  await expect(page.locator('iframe')).toHaveAttribute('sandbox', 'allow-scripts');
  await frame.getByRole('slider').fill('75'); await expect(frame.locator('#result')).toHaveText('75');
  await page.getByRole('button', { name: 'Toggle theme' }).click(); await expect(frame.locator('html')).toHaveAttribute('data-theme', 'dark');
  await page.emulateMedia({ media: 'print' });
  await expect(page.locator('.rich-blog-interactive-fallback')).toBeVisible(); await expect(page.locator('iframe')).toBeHidden();
  await page.emulateMedia({ media: 'screen' }); await expect(frame.locator('#result')).toHaveText('75');
});

test('admin saves retain unfamiliar objects, crops, annotations and rich blocks', async ({ page }) => {
  test.skip(!hasAdmin, 'Requires the sibling TJG-Admin checkout and dependencies.');
  await fixture(page, 'admin'); await expect(page.locator('.tiptap')).toBeVisible();
  await page.locator('.tiptap p').filter({ hasText: 'A retained introduction.' }).first().click(); await page.keyboard.press('End'); await page.keyboard.type(' Updated.');
  await page.getByRole('button', { name: 'Save post fixture' }).click();
  const blocks = JSON.parse((await page.getByTestId('saved-json').textContent())!);
  expect(blocks.find((block: { _key: string }) => block._key === 'future')).toEqual({ _type: 'futureBlock', _key: 'future', custom: { nested: ['must', 'survive'] } });
  const crop = blocks.find((block: { _key: string }) => block._key === 'crop'); expect(crop.crop.left).toBe(.1); expect(crop.hotspot.width).toBe(.4);
  const intro = blocks.find((block: { _key: string }) => block._key === 'intro'); expect(intro.customMetadata.preserve).toBe(true); expect(intro.markDefs[0].note).toBe('Keep annotation'); expect(intro.children[0].marks).toContain('research');
  expect(blocks.find((block: { _key: string }) => block._key === 'callout').icon.svg).toBe('<svg></svg>');
  await expect(page.getByTestId('saved-reader').locator('[data-rich-block]')).toHaveCount(6);
});

test('admin authors charts, imports data and renders the saved result', async ({ page }) => {
  test.skip(!hasAdmin, 'Requires the sibling TJG-Admin checkout and dependencies.');
  await fixture(page, 'admin'); await expect(page.locator('.tiptap')).toBeVisible();
  await page.getByRole('button', { name: 'Insert', exact: true }).click();
  await page.getByRole('option', { name: 'Chart', exact: true }).click();
  const dialog = page.getByRole('dialog'); await dialog.getByLabel('Title', { exact: true }).fill('New benchmark');
  await dialog.getByLabel('Import CSV').setInputFiles({ name: 'benchmark.csv', mimeType: 'text/csv', buffer: Buffer.from('Version,Time\n1,20\n2,12') });
  await dialog.getByLabel('Legend',{exact:true}).selectOption('show');
  await dialog.getByLabel('X-axis scale',{exact:true}).selectOption('linear');
  await expect(dialog.getByLabel('Row 2, column 2')).toHaveValue('20'); await dialog.getByLabel('Row 2, column 2').fill('18');
  await dialog.getByRole('tab', { name: 'Preview', exact: true }).click(); await expect(dialog.locator('.rich-blog-title')).toHaveText('New benchmark');
  await dialog.getByRole('button', { name: 'Save block' }).click(); await expect(dialog).toHaveCount(0);
  await page.getByRole('button', { name: 'Save post fixture' }).click();
  const blocks = JSON.parse((await page.getByTestId('saved-json').textContent())!); expect(blocks.find((block: { title: string }) => block.title === 'New benchmark').data).toContain('1,18');
  expect(blocks.find((block: { title: string }) => block.title === 'New benchmark')).toMatchObject({legendMode:'show',xScale:'linear'});
  await expect(page.getByTestId('saved-reader').getByText('New benchmark', { exact: true }).first()).toBeVisible();
});

test('admin authors comparisons and HTML demos, then edits and saves them again', async ({ page }) => {
  test.skip(!hasAdmin, 'Requires the sibling TJG-Admin checkout and dependencies.');
  await fixture(page, 'admin'); await expect(page.locator('.tiptap')).toBeVisible();
  await page.route('**/api/content/images', route => route.fulfill({ contentType: 'application/json', body: JSON.stringify({ assetRef: 'image-uploaded-1200x800-png' }) }));
  await page.getByRole('button', { name: 'Insert', exact: true }).click();
  await page.getByRole('option', { name: 'Image comparison', exact: true }).click();
  let dialog = page.getByRole('dialog'); await dialog.getByLabel('Title', { exact: true }).fill('New comparison');
  const before = dialog.getByRole('group', { name: 'Before image', exact: true });
  const after = dialog.getByRole('group', { name: 'After image', exact: true });
  await before.getByLabel('Upload image').setInputFiles({ name: 'before.png', mimeType: 'image/png', buffer: Buffer.from('fixture upload') });
  await expect(before.getByLabel('Existing Sanity asset reference')).toHaveValue('image-uploaded-1200x800-png');
  await before.getByLabel('Alternative text').fill('Original interface');
  await after.getByLabel('Existing Sanity asset reference').fill('image-after-1200x800-png'); await after.getByLabel('Alternative text').fill('Updated interface');
  await dialog.getByLabel('Direction').selectOption('vertical'); await dialog.getByLabel('Initial position (%)').fill('35');
  await dialog.getByRole('button', { name: 'Save block' }).click();
  await page.getByRole('button', { name: 'Insert', exact: true }).click();
  await page.getByRole('option', { name: 'Interactive HTML', exact: true }).click();
  dialog = page.getByRole('dialog'); await dialog.getByLabel('Title', { exact: true }).fill('New simulation'); await dialog.getByLabel('Text explanation / fallback').fill('Explore the value with the slider.');
  await dialog.getByRole('tab', { name: 'Preview', exact: true }).click();
  await expect(dialog.frameLocator('iframe').getByRole('slider')).toBeVisible();
  await dialog.getByRole('button', { name: 'Save block' }).click();
  const compareCard = page.locator('.admin-rich-object').filter({ has: page.getByRole('figure', { name: 'New comparison', exact: true }) });
  await compareCard.getByRole('button', { name: 'Edit image comparison' }).click();
  dialog = page.getByRole('dialog'); await expect(dialog.getByLabel('Initial position (%)')).toHaveValue('35'); await dialog.getByLabel('Initial position (%)').fill('60'); await dialog.getByRole('button', { name: 'Save block' }).click();
  await page.getByRole('button', { name: 'Save post fixture' }).click();
  const blocks = JSON.parse((await page.getByTestId('saved-json').textContent())!);
  const compare = blocks.find((block: { title: string }) => block.title === 'New comparison'); expect(compare.initialPosition).toBe(60); expect(compare.orientation).toBe('vertical');
  expect(blocks.find((block: { title: string }) => block.title === 'New simulation').fallbackText).toContain('Explore');
  const saved = page.getByTestId('saved-reader').getByRole('figure', { name: 'New comparison', exact: true });
  await expect(saved.getByRole('slider')).toHaveAttribute('aria-valuenow', '60');
  await saved.locator('.rich-blog-compare').scrollIntoViewIfNeeded();
  const viewport = (await saved.locator('.rich-blog-compare').boundingBox())!;
  await page.mouse.click(viewport.x + viewport.width / 2, viewport.y + viewport.height * .25); expect(Number(await saved.getByRole('slider').getAttribute('aria-valuenow'))).toBeLessThan(30);
});

test('chart kinds render negative values and gaps without invalid SVG geometry', async ({ page }) => {
  test.skip(!hasAdmin, 'Requires the sibling TJG-Admin checkout and dependencies.');
  await fixture(page, 'admin'); await expect(page.locator('.tiptap')).toBeVisible();
  await page.getByRole('button', { name: 'Edit chart', exact: true }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('Data (CSV)').fill('X,A,B\n1,-5,3\n2,,4\n3,8,-2\n4,6,2');
  for (const kind of ['bar', 'stackedBar', 'scatter', 'line']) {
    await dialog.getByLabel('Chart type').selectOption(kind); await dialog.getByRole('tab', { name: 'Preview', exact: true }).click();
    await expect(dialog.locator('.rich-blog-chart')).toBeVisible();
    expect(await dialog.locator('.rich-blog-chart').evaluate(svg => /NaN|Infinity/.test(svg.innerHTML))).toBe(false);
    if (kind === 'bar' || kind === 'stackedBar') await expect(dialog.locator('.recharts-bar-rectangle path').first()).toBeVisible();
    if (kind === 'line') expect(await dialog.locator('.recharts-area-curve').first().getAttribute('d')).toMatch(/M[^M]+M/);
    await dialog.getByRole('tab', { name: 'Edit', exact: true }).click();
  }
});

test('admin rejects invalid JSON instead of submitting the previous visual body', async ({ page }) => {
  test.skip(!hasAdmin, 'Requires the sibling TJG-Admin checkout and dependencies.');
  await fixture(page, 'admin'); await expect(page.locator('.tiptap')).toBeVisible();
  await page.getByRole('button', { name: 'Editor options', exact: true }).click(); await page.getByRole('menuitemradio', { name: 'Code', exact: true }).click(); await page.getByLabel('Portable Text body').fill('[{"broken"');
  await expect(page.getByRole('alert')).toContainText('Fix the Portable Text JSON');
  await page.getByRole('button', { name: 'Save post fixture' }).click(); await expect(page.getByRole('alert')).toContainText('Fix the Portable Text JSON'); await expect(page.getByTestId('saved-json')).toBeEmpty();
});

test('code blocks highlight safely, copy raw code, follow the theme and scroll long lines', async ({ page }) => {
  await page.addInitScript(() => { Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async (value: string) => { document.documentElement.dataset.copied = value; } } }); });
  await page.setViewportSize({ width: 390, height: 1000 }); await fixture(page);
  const block = page.locator('[data-rich-block="codeBlock"]'); await block.scrollIntoViewIfNeeded();
  await expect(block.locator('.rich-blog-code')).toHaveAttribute('data-highlighted', 'true');
  await expect(block.locator('.is-highlighted')).toHaveCount(2); await expect(block.locator('.rich-blog-code-number')).toHaveCount(4);
  const copyButton = block.getByRole('button', { name: 'Copy code' });
  await copyButton.scrollIntoViewIfNeeded(); await copyButton.hover();
  await copyButton.click(); await expect(block.getByRole('status')).toHaveText('Copied');
  expect(await page.locator('html').getAttribute('data-copied')).toContain('export function renderWidget');
  expect(await page.locator('html').getAttribute('data-copied')).not.toContain('1export');
  await expect(block.locator('pre')).toHaveCSS('font-family', /Google Sans Code/);
  expect(await block.locator('pre').evaluate(element => {
    const longest = Math.max(...[...element.querySelectorAll('.rich-blog-code-content')].map(content => content.getBoundingClientRect().width));
    const number = element.querySelector('.rich-blog-code-number')?.getBoundingClientRect().width || 0;
    return element.scrollWidth <= Math.max(element.clientWidth, Math.ceil(longest + number + 40)) + 1;
  })).toBe(true);
  const originalHeight = (await block.locator('.rich-blog-code-line').first().boundingBox())!.height;
  const wrap = block.getByRole('button', { name: 'Wrap lines', exact: true });
  await expect(wrap).toHaveAttribute('aria-pressed', 'false'); await wrap.click(); await expect(wrap).toHaveAttribute('aria-pressed', 'true');
  expect((await block.locator('.rich-blog-code-line').first().boundingBox())!.height).toBeGreaterThan(originalHeight);
  expect(await block.locator('pre').evaluate(element => element.scrollWidth <= element.clientWidth + 1)).toBe(true);
  await block.getByRole('button', { name: 'Copy code' }).click(); expect(await page.locator('html').getAttribute('data-copied')).toContain('export function renderWidget');
  await page.setViewportSize({ width: 1200, height: 1000 });
  await expect(wrap).toHaveCount(0);
  await page.setViewportSize({ width: 390, height: 1000 });
  await expect(wrap).toHaveAttribute('aria-pressed', 'true');
  await wrap.click(); await expect(wrap).toHaveAttribute('aria-pressed', 'false');
  await page.setViewportSize({ width: 1200, height: 1000 });
  await expect(wrap).toHaveCount(0);
  const token = block.locator('.rich-blog-code-token').first(); const colour = await token.evaluate(element => getComputedStyle(element).color);
  await page.getByRole('button', { name: 'Toggle theme' }).click(); await expect.poll(() => token.evaluate(element => getComputedStyle(element).color)).not.toBe(colour);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test('admin authors code blocks with keyboard tabs and preserves them on save', async ({ page }) => {
  test.skip(!hasAdmin, 'Requires the sibling TJG-Admin checkout and dependencies.');
  await fixture(page, 'admin'); await expect(page.locator('.tiptap')).toBeVisible();
  await page.getByRole('button', { name: 'Insert', exact: true }).click();
  await page.getByRole('option', { name: 'Code block', exact: true }).click();
  const dialog = page.getByRole('dialog'); await dialog.getByLabel('Filename').fill('Main.kt'); await expect(dialog.getByLabel('Language', { exact: true })).toHaveValue('auto');
  await dialog.getByLabel('Code', { exact: true }).fill('fun main() {\n  println("<script> is text")\n}');
  await dialog.getByLabel('Highlight lines (for example 1,3-5)').fill('2');
  await dialog.getByRole('tab', { name: 'Edit', exact: true }).focus(); await page.keyboard.press('ArrowRight');
  await expect(dialog.getByRole('tab', { name: 'Preview' })).toHaveAttribute('aria-selected', 'true');
  await expect(dialog.locator('.rich-blog-code')).toHaveAttribute('data-highlighted', 'true');
  await expect(dialog.locator('.rich-blog-code-header')).toContainText('kotlin');
  await expect(dialog.getByRole('button',{name:'Wrap lines'})).toHaveCount(0);
  await expect(dialog.getByRole('region', { name: 'Main.kt' })).toContainText('<script> is text'); await expect(dialog.locator('.rich-blog-code script')).toHaveCount(0);
  await dialog.getByRole('button', { name: 'Save block' }).click(); await page.getByRole('button', { name: 'Save post fixture' }).click();
  const blocks = JSON.parse((await page.getByTestId('saved-json').textContent())!); expect(blocks.find((block: { filename: string }) => block.filename === 'Main.kt')).toMatchObject({ _type: 'codeBlock', language: 'auto', highlightLines: '2' });
});

test('article spacing does not stack prose margins, block margins and category padding', async ({ page }) => {
  await page.setViewportSize({ width: 539, height: 1038 }); await fixture(page, 'article-spacing');
  await page.locator('body').evaluate(element => element.classList.add('post-reading-active'));
  for (const width of [1440, 390, 539]) {
    await page.setViewportSize({ width, height:1038 });
    const insets = await page.locator('.portable-text').evaluate(root => {
      const rect = root.getBoundingClientRect();
      return Array.from(root.querySelectorAll(':scope > :is(p,h3)'), node => {
        const text = node.getBoundingClientRect();
        return [Math.round(text.left - rect.left), Math.round(rect.right - text.right)];
      });
    });
    expect(insets).toEqual([[0,0],[0,0],[0,0]]);
  }
  await expect.poll(() => page.locator('.portable-text').evaluate(root => [...root.children].slice(1).map(element => element.getBoundingClientRect().top - element.previousElementSibling!.getBoundingClientRect().bottom))).toEqual([15, 21, 15, 15]);
  for (const heading of await page.locator('.portable-text .ui-subheader').all()) await expect(heading).toHaveCSS('padding-top', '0px');
  const table = page.locator('[data-rich-block=dataTable]');
  const caption = table.locator('figcaption');
  expect((await caption.boundingBox())!.y - ((await table.locator('[data-slot=table-container]').boundingBox())!.y + (await table.locator('[data-slot=table-container]').boundingBox())!.height)).toBe(8);
});

test('site accordions reuse SESL rows and support keyboard focus and expansion', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 900 }); await fixture(page, 'accordion-site');
  const heading = page.getByRole('heading', { name: 'How this works', level: 2 });
  const reference = page.getByRole('heading', { name: 'Reference category', level: 2 });
  for (const property of ['font', 'padding', 'margin']) await expect(heading).toHaveCSS(property, await reference.evaluate((element, key) => getComputedStyle(element).getPropertyValue(key), property));
  const first = page.getByRole('button', { name: 'Methodology' }), second = page.getByRole('button', { name: 'Additional detail' });
  await expect(first).toHaveClass(/ui-row-interactive/); await expect(first).toHaveAttribute('data-row-kind', 'action');
  await first.focus(); await page.keyboard.press('Enter'); await expect(first).toHaveAttribute('aria-expanded', 'true');
  await expect(page.getByRole('region', { name: 'Methodology' })).toContainText('example workload');
  await page.getByRole('region', { name: 'Methodology' }).hover();
  const wholeSection = first.locator('..');
  expect(await wholeSection.evaluate(element => getComputedStyle(element).backgroundColor)).not.toBe('rgba(0, 0, 0, 0)');
  await expect(first).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
  await page.keyboard.press('ArrowDown'); await expect(second).toBeFocused(); await page.keyboard.press('Space');
  await expect(second).toHaveAttribute('aria-expanded', 'true'); await expect(first).toHaveAttribute('aria-expanded', 'false');
  await page.screenshot({ path: 'test-results/sesl-blog-accordion.png', fullPage: true });
});

test('native and preserved article tables use shadcn and retain headings and links', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 900 }); await fixture(page);
  const native = page.getByRole('table', { name: 'Compatibility' }); await expect(native).toHaveAttribute('data-slot', 'table');
  await expect(native.locator('thead th').first()).toHaveAttribute('scope', 'col'); await expect(native.locator('tbody th').first()).toHaveAttribute('scope', 'row');
  const legacy = page.getByRole('table', { name: 'Preserved article table' }); await expect(legacy).toHaveAttribute('data-slot', 'table');
  await expect(legacy.getByRole('link', { name: 'Preserved link' })).toHaveAttribute('href', 'https://example.com');
  await expect(legacy.locator('th').first()).toHaveAttribute('scope', 'col');
  await expect(native).toHaveCSS('border-collapse', 'collapse');
  await expect(native.locator('thead')).not.toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
  await expect(native.locator('tbody tr').first()).toHaveCSS('border-bottom-width', '1px');
  await expect(native.locator('tbody td').first()).toHaveCSS('padding', '12px 16px');
  const nativeCaption = page.getByText('All three editors share the same document fields.', { exact: true });
  await expect(nativeCaption).toHaveCSS('text-align', 'center');
  expect(await nativeCaption.evaluate(element => element.getBoundingClientRect().width <= element.parentElement!.getBoundingClientRect().width - 20)).toBe(true);
  await expect(native).toHaveAttribute('aria-describedby', await nativeCaption.getAttribute('id') as string);
  const caption = page.getByText('Example legacy caption', { exact: true });
  await expect(caption).toHaveCSS('text-align', 'center'); expect(await caption.evaluate(element => element.getBoundingClientRect().width <= element.parentElement!.getBoundingClientRect().width - 20)).toBe(true);
  const scroll = native.locator('..');
  await expect(scroll).toHaveAttribute('data-more-right','');
  await scroll.evaluate(el => { el.scrollLeft = el.scrollWidth; });
  await expect(scroll).toHaveAttribute('data-more-left','');
  await expect(scroll).not.toHaveAttribute('data-more-right','');
  await expect(scroll).toHaveCSS('border-radius', '28px'); await expect(legacy.locator('..')).toHaveCSS('border-radius', '28px'); await scroll.focus(); await expect(scroll).toBeFocused();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test('admin authors tables and expandable sections and preserves them on save', async ({ page }) => {
  test.skip(!hasAdmin, 'Requires the sibling TJG-Admin checkout and dependencies.');
  await fixture(page, 'admin'); await expect(page.locator('.tiptap')).toBeVisible();
  await page.getByRole('button', { name: 'Insert', exact: true }).click();
  await page.getByRole('option', { name: 'Table', exact: true }).click();
  let dialog = page.getByRole('dialog'); await dialog.getByLabel('Title', { exact: true }).fill('New compatibility table');
  await dialog.getByLabel('Data (CSV)', { exact: true }).fill('Feature,Support\nTables,Yes\nSections,Yes');
  await dialog.getByLabel('Row 2, column 2').fill('Available'); await expect(dialog.getByRole('table', { name: 'Editable data cells' })).toHaveAttribute('data-slot', 'table');
  await dialog.getByRole('button', { name: 'Save block' }).click();
  await page.getByRole('button', { name: 'Insert', exact: true }).click();
  await page.getByRole('option', { name: 'Expandable sections', exact: true }).click();
  dialog = page.getByRole('dialog'); await dialog.getByLabel('Title', { exact: true }).fill('New FAQ');
  await dialog.getByLabel('Heading', { exact: true }).fill('How do I edit this?'); await dialog.getByLabel('Content', { exact: true }).fill('Use the block editor.');
  await dialog.getByRole('button', { name: 'Add section' }).click();
  await dialog.getByLabel('Heading', { exact: true }).nth(1).fill('Where is the data?'); await dialog.getByLabel('Content', { exact: true }).nth(1).fill('In Sanity.');
  await dialog.getByRole('tab', { name: 'Preview' }).click(); await dialog.getByRole('button', { name: 'How do I edit this?' }).click();
  await expect(dialog.getByRole('region', { name: 'How do I edit this?' })).toHaveText('Use the block editor.');
  await dialog.getByRole('button', { name: 'Save block' }).click(); await page.getByRole('button', { name: 'Save post fixture' }).click();
  const blocks = JSON.parse((await page.getByTestId('saved-json').textContent())!);
  expect(blocks.find((block: { title: string }) => block.title === 'New FAQ').items).toHaveLength(2);
  expect(blocks.find((block: { title: string }) => block.title === 'New FAQ').items.every((item: { _type: string }) => item._type === 'accordionItem')).toBe(true);
  expect(blocks.find((block: { title: string }) => block.title === 'New compatibility table').data).toContain('Tables,Available');
});

test('interactive shadcn bar chart switches series through its totals', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 900 }); await fixture(page, 'bar-chart', 'dark');
  const chart = page.locator('[data-rich-block="chart"]');
  const desktop = chart.getByRole('button', { name: 'Desktop', exact: true }), mobile = chart.getByRole('button', { name: 'Mobile', exact: true });
  await expect(desktop).toHaveAttribute('aria-pressed', 'true'); await expect(desktop).toContainText('5,175'); await expect(mobile).toContainText('5,445');
  await expect(chart.locator('.recharts-bar')).toHaveCount(1);
  const initialFill = await chart.locator('.recharts-bar-rectangle path').first().getAttribute('fill');
  await mobile.click(); await expect(mobile).toHaveAttribute('aria-pressed', 'true'); await expect(desktop).toHaveAttribute('aria-pressed', 'false');
  await expect(chart.locator('.recharts-bar')).toHaveCount(1);
  expect(await chart.locator('.recharts-bar-rectangle path').first().getAttribute('fill')).not.toBe(initialFill);
  await expect(chart.getByRole('table')).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.screenshot({ path: 'test-results/interactive-chart-dark-mobile.png', fullPage: true });
  await page.setViewportSize({ width: 1440, height: 1000 }); await page.screenshot({ path: 'test-results/interactive-chart-dark-desktop.png', fullPage: true });
});

test('stacked bars round only exposed ends and series states have separate feedback', async ({ page }) => {
  await page.setViewportSize({ width: 900, height: 900 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await fixture(page, 'stacked-chart', 'dark');
  const chart = page.locator('[data-rich-block="chart"]');
  const bars = chart.locator('.recharts-bar').filter({ has: page.locator('.recharts-bar-rectangle path') });
  await expect(bars).toHaveCount(2);
  await expect(bars.first().locator('path').first()).not.toHaveAttribute('d', /A/);
  await expect(bars.last().locator('path').first()).toHaveAttribute('d', /A 3,3/);
  await expect(chart.locator('.rich-blog-chart-legend')).toContainText('Passed');
  const passed = chart.getByRole('button', { name: 'Passed', exact: true });
  const color = () => passed.evaluate(element => getComputedStyle(element).backgroundColor);
  const selected = await color();
  await passed.hover();
  const hovered = await color();
  await page.mouse.down();
  const pressed = await color();
  const distinct = new Set([selected, hovered, pressed]);
  expect(distinct.size).toBe(3);
  await page.mouse.up();
  await expect(passed).toHaveAttribute('aria-pressed', 'false');
  await expect(bars).toHaveCount(1);
  await expect(bars.first().locator('path').first()).toHaveAttribute('d', /A 3,3/);
  await passed.click();
  await expect(bars).toHaveCount(2);
  await expect(bars.first().locator('path').first()).not.toHaveAttribute('d', /A/);
  await expect(bars.last().locator('path').first()).toHaveAttribute('d', /A 3,3/);
});

test('chart hover uses One UI Sans and gives the label and value room on mobile', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 900 });
  await fixture(page, 'bar-chart', 'dark');
  const chart = page.locator('[data-rich-block="chart"]');
  const bars = chart.locator('.recharts-bar-rectangle path');
  const tooltip = chart.locator('.rich-blog-chart-tooltip');
  await expect(chart.locator('.recharts-cartesian-axis-tick-value').first()).toHaveCSS('font-family', /One UI Sans/);
  for (const i of [0, 1]) {
    await bars.nth(i).hover();
    const row = tooltip.locator('.rich-blog-chart-tooltip-row');
    const value = row.locator('.rich-blog-chart-tooltip-value');
    await expect(row).toContainText('Desktop');
    await expect(value).toHaveText(i === 0 ? '100' : '105');
    await expect(value).toHaveCSS('font-family', /One UI Sans/);
    const labelBox = (await row.getByText('Desktop', { exact: true }).boundingBox())!;
    const valueBox = (await value.boundingBox())!;
    expect(valueBox.x - labelBox.x - labelBox.width).toBeGreaterThanOrEqual(8);
    const box = (await tooltip.boundingBox())!;
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual(390);
  }
  await page.mouse.move(0, 0);
  await expect(tooltip).toBeHidden();
});

test('text hints support hover, focus, Escape and tap without exposing markup', async ({ page }) => {
  await fixture(page, 'reader', 'dark');
  const trigger = page.getByRole('button', { name: 'annotated text', exact: true });
  await trigger.hover(); const content = page.locator('[data-slot="hover-card-content"]');
  await expect(content).toContainText('A useful detail'); await expect(content).toContainText('Editable in Admin and Studio');
  await trigger.focus(); await page.keyboard.press('Escape'); await expect(content).toHaveCount(0);
  await page.keyboard.press('Tab'); await trigger.focus(); await expect(content).toBeVisible();
  await page.keyboard.press('Escape'); await page.mouse.move(0, 0); await trigger.click(); await expect(content).toBeVisible();
  await page.getByRole('heading', { level: 1 }).click(); await expect(content).toHaveCount(0);
});

test('admin annotates selected text with a hint and preserves edits on save', async ({ page }) => {
  test.skip(!hasAdmin, 'Requires the sibling TJG-Admin checkout and dependencies.');
  await fixture(page, 'admin'); await expect(page.locator('.tiptap')).toBeVisible();
  const paragraph = page.locator('.tiptap p').filter({ hasText: 'A retained introduction.' }).first();
  await paragraph.click({ clickCount: 3 });
  await page.getByRole('button', { name: 'Hint', exact: true }).click();
  let dialog = page.getByRole('dialog'); await dialog.getByLabel('Hint title').fill('More context'); await dialog.getByLabel('Hint information').fill('Helpful information <script> stays text.'); await dialog.getByLabel('Hint footer').fill('Source notes');
  await dialog.getByRole('button', { name: 'Save hint', exact: true }).click(); await expect(dialog).toHaveCount(0);
  await paragraph.locator('[data-inline-hint]').hover(); await expect(page.locator('[data-slot=hover-card-content]')).toContainText('Helpful information <script> stays text.');
  await paragraph.locator('[data-inline-hint]').click(); await page.getByRole('button', { name: 'Hint', exact: true }).click();
  dialog = page.getByRole('dialog'); await expect(dialog.getByLabel('Hint information')).toHaveValue('Helpful information <script> stays text.'); await dialog.getByLabel('Hint information').fill('Updated explanation'); await dialog.getByRole('button', { name: 'Save hint', exact: true }).click();
  await page.getByRole('button', { name: 'Save post fixture' }).click();
  const blocks = JSON.parse((await page.getByTestId('saved-json').textContent())!); const intro = blocks.find((block: { _key: string }) => block._key === 'intro');
  const hint = intro.markDefs.find((definition: { _type: string }) => definition._type === 'hint'); expect(hint).toMatchObject({ title: 'More context', text: 'Updated explanation', footer: 'Source notes' });
  expect(intro.children[0].marks).toContain(hint._key); expect(intro.markDefs.find((definition: { _key: string }) => definition._key === 'research').note).toBe('Keep annotation');
});

test('HTML inherits the site font, keeps author overrides and outlines only similar backgrounds', async ({ page }) => {
  await fixture(page, 'reader', 'light');
  const iframe = page.locator('iframe'); const frame = page.frameLocator('iframe');
  await page.locator('.rich-blog-interactive').scrollIntoViewIfNeeded();
  await expect(frame.locator('body')).toHaveCSS('font-family', /One UI Sans/);
  await expect(frame.locator('body')).toHaveCSS('padding', '0px');
  await expect(iframe).toHaveAttribute('data-outline', 'true'); await expect(iframe).toHaveCSS('outline-width', '1px');
  await expect.poll(() => frame.locator('body').evaluate(async () => { await document.fonts.ready; return [...document.fonts].some(font => font.family.includes('One UI Sans') && font.status === 'loaded'); })).toBe(true);
  await frame.locator('body').evaluate(element => { element.style.backgroundColor = '#003c80'; element.style.fontFamily = 'monospace'; });
  await expect(iframe).toHaveAttribute('data-outline', 'false'); await expect(frame.locator('body')).toHaveCSS('font-family', 'monospace');
  const pageColour = await page.locator('html').evaluate(element => getComputedStyle(element).backgroundColor);
  await frame.locator('body').evaluate((element, colour) => { element.style.backgroundColor = colour; }, pageColour);
  await expect(iframe).toHaveAttribute('data-outline', 'true');
});

test('chart totals respond to the card width and keep one series visible', async ({page}) => {
  await page.setViewportSize({width:1440,height:900});
  await fixture(page,'stacked');
  await expect(page.locator('.rich-blog-chart-metric strong')).toHaveCount(3);
  for (const width of [756,612,499,390,320]) {
    await page.locator('main').evaluate((el,w) => {el.style.width=w+'px';},width);
    expect(await page.locator('.rich-blog-chart-metric strong').evaluateAll(nodes =>
      nodes.length === 3 && nodes.every(el => el.scrollWidth <= el.clientWidth && el.clientHeight <= parseFloat(getComputedStyle(el).lineHeight) + 1))).toBe(true);
  }
  await expect(page.getByRole('button',{name:'Fetch'})).toHaveAccessibleDescription('31.7 Mean · ms');
  await page.getByRole('button',{name:'Fetch'}).click();
  await page.getByRole('button',{name:'Process'}).click();
  await expect(page.getByRole('button',{name:'Render'})).toBeDisabled();
  // Filtered stack members stay mounted to preserve their order. Only count painted series.
  await expect(page.locator('.recharts-bar').filter({has:page.locator('.recharts-bar-rectangle path')})).toHaveCount(1);
});

test('article search reveals collapsed answers and updates equal-count highlights', async ({page}) => {
  await page.setViewportSize({width:1440,height:900});
  await fixture(page,'search-article');
  const input = page.locator('.post-search-input');
  for (const word of ['workload','explanation']) {
    await input.fill(word);
    await expect.poll(() => page.evaluate(() => String([...CSS.highlights.get('post-search-active') || []][0]))).toBe(word);
    await expect(page.locator('.post-search-find-count')).toHaveText('1 of 1');
    await page.getByRole('button',{name:'Next match'}).click();
    await expect(page.locator('.rich-blog-accordion-panel:visible')).toContainText(word);
  }
});

test('returning from an article restores filters, loaded pages and scroll', async ({page}) => {
  await fixture(page,'list');
  await page.route('https://rich-blog.test/api/blog/posts*',route => {
    const params = new URL(route.request().url()).searchParams;
    return route.fulfill({json:{posts:[{slug:params.get('q')+'-'+params.get('page')}],hasMore:true}});
  });
  await page.getByRole('textbox').fill('cards');
  await page.getByText('Design',{exact:true}).click();
  await expect(page.locator('output')).toHaveText('design cards-1');
  await page.getByText('Load more').click();
  await expect(page.locator('output')).toHaveText('design cards-1,cards-2');
  await page.getByText('Read',{exact:true}).click();
  await page.goBack();
  await page.addScriptTag({content:script});
  await expect(page.getByRole('textbox')).toHaveValue('cards');
  await expect(page.locator('output')).toHaveText('design cards-1,cards-2');
  await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(0);
});

test('shared draft preview keeps media within the canvas and isolates legacy markup', async ({page}) => {
  await fixture(page,'preview','dark');
  for (const width of [390,612,1440]) {
    await page.setViewportSize({width,height:900});
    await expect(page.locator('.rich-blog-chart-metric')).toHaveCount(2);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    const paragraph = page.locator('p:has(s)');
    await expect(paragraph).toHaveCSS('text-align','center');
    expect((await paragraph.boundingBox())!.x).toBe((await page.getByText('Draft heading',{exact:true}).boundingBox())!.x);
    expect((await paragraph.boundingBox())!.width).toBe((await page.locator('.rb-article-preview').boundingBox())!.width);
    await expect(page.frameLocator('iframe[title="HTML preview"]').locator('p')).toHaveText('Backup');
  }
});

test('Figma waits until the deck clears the floating search area', async ({ page }) => {
  await page.route('https://embed.figma.com/deck/test', route =>
    route.fulfill({ contentType: 'text/html', body: '<p>Deck ready</p>' }));
  await page.setViewportSize({ width: 1280, height: 1010 });
  await fixture(page, 'figma-scroll');
  const link = page.getByText('Deck preview');
  await link.evaluate(el => window.scrollBy({ top: el.getBoundingClientRect().top - innerHeight + 185, behavior: 'instant' }));
  // More than 35% of the deck is in the viewport, partly behind search.
  await page.waitForTimeout(350);
  await expect(page.locator('.blog-embed-slot iframe')).toHaveCount(0);
  await link.scrollIntoViewIfNeeded();
  await expect(page.frameLocator('.blog-embed-slot iframe').getByText('Deck ready')).toBeVisible();
});

test('reader skips fly-by embeds and preserves a player after stopping', async ({ page }) => {
  let starts = 0;
  await page.route('https://www.youtube.com/embed/test', route => {
    starts++;
    return route.fulfill({ contentType: 'text/html', body: '<p>Ready</p>' });
  });
  await page.setViewportSize({ width: 1066, height: 800 });
  await fixture(page, 'embed-scroll');
  const link = page.getByText('Player preview');
  await link.evaluate(async element => {
    const frame = () => new Promise(requestAnimationFrame);
    for (let i = 0; i < 4; i++) await frame();
    element.scrollIntoView({ block: 'center', behavior: 'instant' });
    await frame();
    await frame();
    window.scrollTo({ top: 0, behavior: 'instant' });
  });
  // Allow the cancelled activation timer to expire.
  await page.waitForTimeout(300);
  expect(starts).toBe(0);
  await link.scrollIntoViewIfNeeded();
  await expect(page.frameLocator('.blog-embed-slot iframe').getByText('Ready')).toBeVisible();
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
  await page.locator('.blog-embed-slot').scrollIntoViewIfNeeded();
  await expect(page.frameLocator('.blog-embed-slot iframe').getByText('Ready')).toBeVisible();
  expect(starts).toBe(1);
});

test('reader stress – text, stable layout, fast jumps and resizing with a stalled embed', async ({page, browserName}) => {
  test.setTimeout(90000);
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  let release!: () => void;
  const stall = new Promise<void>(resolve => { release = resolve; });
  let requests = 0;
  await page.route('https://www.youtube.com/embed/test', async route => {
    requests++;
    await stall;
    await route.fulfill({contentType:'text/html', body:'<p>Video loaded</p>'});
  });
  await page.setViewportSize({ width: 390, height: 844 });
  await fixture(page, 'stress', 'dark');
  await expect(page.getByText('Introduction before the slow embed.')).toBeInViewport();
  await expect(page.getByText('End of the article.')).toBeAttached();
  await expect.poll(() => requests).toBe(1);
  await expect(page.getByText('Video preview')).toBeInViewport();
  const sections = page.locator('article > section');
  const demo = sections.first().locator('.rich-blog-interactive');
  const offset = () => sections.evaluateAll(items => items.map(item => item.getBoundingClientRect().top + scrollY));
  const initial = await offset();
  await expect(sections.last().locator('iframe, .recharts-surface')).toHaveCount(0);
  await expect(sections.last().locator('.rich-blog-interactive-fallback')).toBeVisible();
  await demo.scrollIntoViewIfNeeded();
  const input = demo.frameLocator('iframe').getByRole('slider');
  await input.press('ArrowRight');
  await expect(input).toHaveValue('51');
  await expect(sections.first().locator('.recharts-area-curve')).toHaveCount(2);
  const empty = await page.evaluate(async () => {
    const gaps: number[] = [];
    const end = document.documentElement.scrollHeight - innerHeight;
    const steps = Math.ceil(end / (innerHeight * .85));
    for (let i = 0; i <= steps * 2; i++) {
      const top = Math.round(end * (1 - Math.abs(steps - i) / steps));
      window.scrollTo({ top, behavior: 'instant' });
      await new Promise(requestAnimationFrame);
      const painted = [.15, .35, .5, .7, .9].some(y =>
        document.elementsFromPoint(innerWidth / 2, innerHeight * y).some(el =>
          el.matches('p,h1,h2,a,button,pre,table,img,iframe,svg,.rich-blog-placeholder,.rich-blog-interactive-fallback') &&
          getComputedStyle(el).visibility === 'visible'));
      if (!painted) gaps.push(top);
    }
    return gaps;
  });
  expect(empty).toEqual([]);
  release();
  await expect(page.frameLocator('.blog-embed-slot iframe').getByText('Video loaded')).toBeVisible();
  await expect(page.locator('.rich-blog-interactive.is-running')).toHaveCount(8);
  await expect(page.locator('.recharts-area-curve')).toHaveCount(16);
  await expect(input).toHaveValue('51');
  const final = await offset();
  expect(Math.max(...final.map((y, i) => Math.abs(y - initial[i])))).toBeLessThanOrEqual(2);
  const widths = browserName === 'webkit' ? [320, 360, 390, 430, 600, 768, 820, 1024] :
    [320, 375, 480, 600, 699, 700, 768, 769, 900, 1024, 1280, 1440, 1920, 2560];
  for (const width of widths) {
    await page.setViewportSize({width, height: width === 820 ? 390 : 900});
    const overflows = await page.evaluate(async () => {
      await new Promise(requestAnimationFrame);
      await new Promise(requestAnimationFrame);
      return [...document.querySelectorAll('html, article, section:first-of-type :is(.rich-blog,.rich-blog-code-header,.rich-blog-chart-header,.rich-blog-interactive,.rich-blog-accordion)')]
        .filter(el => el.scrollWidth > el.clientWidth + 1)
        .map(el => [el.className || el.tagName, el.scrollWidth, el.clientWidth]);
    });
    expect.soft(overflows, 'overflow at ' + width).toEqual([]);
  }
  await expect(input).toHaveValue('51');
  expect(errors).toEqual([]);
});

test('reader stress · wrapped callouts keep the same gap as adjacent paragraphs', async ({ page }) => {
  await fixture(page, 'reader', 'dark');
  await page.locator('main').evaluate(main => {
    document.body.classList.add('post-reading-active');
    main.classList.add('post-reader');
    main.innerHTML = `<article class="body-text portable-text">
      <h3 class="content-heading-h3">Synced patterns</h3>
      <div><aside class="blog-callout blog-callout--tip">
        <strong>Challenge</strong><p class="blog-callout-body">Try the slider.</p>
      </aside></div>
      <p>First paragraph</p><p>Second paragraph</p>
    </article>`;
  });
  const gaps = await page.locator('.blog-callout').evaluate(card => {
    const wrapper = card.parentElement!;
    const heading = wrapper.previousElementSibling!;
    const paragraph = wrapper.nextElementSibling!;
    const box = (el: Element) => el.getBoundingClientRect();
    return [
      box(card).top - box(heading).bottom,
      box(paragraph).top - box(card).bottom,
      box(paragraph.nextElementSibling!).top - box(paragraph).bottom,
    ];
  });
  expect(gaps).toEqual(Array(3).fill(15));
  await expect(page.locator('.blog-callout-body')).toHaveCSS('margin-bottom', '0px');
});

test('reader stress · transparent screenshots are centred without a backing card',async({page})=>{
  await fixture(page,'reader','dark');
  await page.setViewportSize({width:1024,height:720});
  await page.locator('main').evaluate(element=>{
    element.innerHTML='<article class="body-text portable-text"><figure class="portable-image" style="--blog-media-ratio:1.229"><div class="portable-image-frame"><img width="2566" height="2088" alt="Window" src="https://cdn.sanity.io/images/transparent"></div></figure></article>';
  });
  const frame=page.locator('.portable-image-frame');
  await expect(frame).toHaveCSS('background-color','rgba(0, 0, 0, 0)');
  for(const width of [320,390,744,1024,1440]){
    await page.setViewportSize({width,height:720});
    const bounds=await frame.evaluate(el=>{
      const image=el.querySelector('img')!.getBoundingClientRect(),figure=el.parentElement!.getBoundingClientRect();
      return {offset:image.left+image.width/2-figure.left-figure.width/2,width:image.width,max:figure.width};
    });
    expect(Math.abs(bounds.offset)).toBeLessThan(1);
    expect(bounds.width).toBeLessThanOrEqual(bounds.max);
  }
});

test('admin adds a gallery from the library and duplicates it from Blocks',async({page})=>{
  test.skip(!hasAdmin,'Requires Admin');
  await fixture(page,'admin');
  await page.route('**/api/content/library?*',route=>route.fulfill({json:[{_id:'image-library-1200x800-png',title:'Library image',url:'https://cdn.sanity.io/images/sample'}]}));
  await page.getByRole('button',{name:'Insert',exact:true}).click();
  await page.getByRole('option',{name:'Gallery',exact:true}).click();
  const dialog=page.getByRole('dialog');
  await dialog.getByRole('button',{name:'Add image'}).click();
  await dialog.getByRole('button',{name:'Media library'}).click();
  await dialog.getByRole('button',{name:'Library image'}).click();
  await dialog.getByLabel('Alternative text').fill('A screenshot');
  await dialog.getByRole('button',{name:'Save block'}).click();
  await page.getByRole('button',{name:'Blocks',exact:true}).click();
  await dialog.getByRole('button',{name:/^\d+\. Gallery$/}).locator('..').getByText('Duplicate').click();
  await page.keyboard.press('Escape');
  await page.getByRole('button',{name:'Save post fixture'}).click();
  const blocks=JSON.parse((await page.getByTestId('saved-json').textContent())!);
  const galleries=blocks.filter((b:{_type:string})=>b._type==='gallery');
  expect(galleries).toHaveLength(2);
  expect(galleries[0]._key).not.toEqual(galleries[1]._key);
  expect(galleries[0].images[0].alt).toBe('A screenshot');
});

test('Admin serializes autosaves and sends the latest revision on publish',async({page})=>{
  test.skip(!hasAdmin,'Requires Admin');
  const compiled=await build({stdin:{loader:'tsx',resolveDir:process.cwd(),contents:`
    import {createRoot} from 'react-dom/client';
    import {PostEditorForm} from 'admin-editor-form';
    createRoot(document.querySelector('main')).render(<PostEditorForm id="demo" submitAction={async(_,data)=>{
      document.querySelector('output').textContent=data.get('draftRev')+' '+data.get('title');
      return {error:''};
    }}><input name="draftRev" type="hidden" defaultValue="first"/>
      <input aria-label="Title" name="title"/><button name="intent" value="publish">Publish</button></PostEditorForm>);
  `},bundle:true,write:false,jsx:'automatic',platform:'browser',
    define:{'process.env.NODE_ENV':'"production"'},
    alias:{'admin-editor-form':path.join(adminRoot,'src/components/post-editor-form.tsx'),react:path.resolve('node_modules/react')},
    plugins:[{name:'in-memory-drafts',setup(builder){
      builder.onResolve({filter:/app\/actions\/content$/},()=>({path:'actions',namespace:'mock'}));
      builder.onLoad({filter:/.*/,namespace:'mock'},()=>({contents:`
        export async function autosaveDraft(id,data){
          const rev=data.get('draftRev');
          document.querySelector('aside').textContent+=rev+' ';
          await new Promise(resolve=>setTimeout(resolve,400));
          if(data.get('title')==='Offline') throw new Error('Connection lost');
          return {id,rev:rev==='first'?'second':'third'};
        }
      `}));
    }}]});
  await page.setContent('<main></main><aside></aside><output></output>');
  await page.addScriptTag({content:compiled.outputFiles[0].text});
  await page.getByLabel('Title').fill('Offline');
  await expect(page.locator('small')).toContainText('Autosave failed');
  await expect(page.getByLabel('Title')).toHaveValue('Offline');
  await expect(page.locator('form')).toHaveAttribute('data-unsaved','true');
  await page.getByLabel('Title').fill('One');
  await expect(page.locator('aside')).toHaveText('first first');
  await expect(page.locator('small')).toContainText('Draft saved');
  await page.getByLabel('Title').fill('Two');
  await expect(page.locator('aside')).toHaveText('first first second');
  await page.getByRole('button',{name:'Publish'}).click();
  await expect(page.locator('output')).toHaveText('third Two');
});
