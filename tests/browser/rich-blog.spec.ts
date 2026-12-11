import { test, expect, type Page } from '@playwright/test';
import { build } from 'esbuild';
import fs from 'node:fs';
import path from 'node:path';

let script: string, css: string;
const adminRoot = process.env.RICH_BLOG_ADMIN_ROOT || path.resolve('../TJG-Admin');
const hasAdmin = fs.existsSync(path.join(adminRoot, 'node_modules/@tiptap/core/package.json'));
test.beforeAll(async () => {
  const bundle = await build({ entryPoints: ['tests/browser/fixtures/rich-blog.tsx'], bundle: true, write: false, outdir: 'rich-blog-fixture', jsx: 'automatic', platform: 'browser',
    define: { 'process.env.NODE_ENV': '"production"', 'process.env.NEXT_PUBLIC_SANITY_PROJECT_ID': '"test123"', 'process.env.NEXT_PUBLIC_SANITY_DATASET': '"production"' }, loader: { '.ttf': 'dataurl', '.woff2': 'dataurl' },
    alias: { 'next/image': path.resolve('tests/browser/fixtures/image.tsx'), 'next/link': path.resolve('tests/browser/fixtures/link.tsx'), 'next/navigation': path.resolve('tests/browser/fixtures/navigation.ts'), 'next/dynamic': path.resolve('tests/browser/fixtures/dynamic.tsx'), 'tjg-admin-body-editor': hasAdmin ? path.join(adminRoot, 'src/components/body-editor.tsx') : path.resolve('tests/browser/fixtures/admin-editor-unavailable.tsx'), '@': path.join(adminRoot, 'src'), react: path.resolve('node_modules/react'), 'react-dom': path.resolve('node_modules/react-dom') },
  });
  script = bundle.outputFiles.find(file => file.path.endsWith('.js'))!.text;
  css = bundle.outputFiles.find(file => file.path.endsWith('.css'))!.text;
});
async function fixture(page: Page, mode = 'reader', theme = 'light') {
  await page.route('https://rich-blog.test/**', route => route.fulfill({ contentType: 'text/html', body: `<!doctype html><html data-theme="${theme}" data-sesl-redesign><head><title>Rich blog test</title></head><body><div id="fixture"></div></body></html>` }));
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
    await page.mouse.move(rect.x + rect.width * .2, rect.y + rect.height / 2); await page.mouse.down(); await page.mouse.move(rect.x + rect.width * .8, rect.y + rect.height / 2); await page.mouse.up();
    expect(Number(await range.getAttribute('aria-valuenow'))).toBeGreaterThan(75);
    await compare.getByRole('button', { name: 'Reset position' }).click(); await expect(range).toHaveAttribute('aria-valuenow', '50');
    await compare.getByRole('button', { name: 'Side by side' }).click(); await expect(range).toHaveAttribute('data-disabled', '');
    await compare.getByRole('button', { name: 'Side by side' }).click();
    await expect(compare.locator('[data-slot=card]')).toHaveCSS('border-radius', '14px');
    await expect(compare.locator('[data-slot=card]')).toHaveCSS('background-color', theme === 'dark' ? 'rgb(23, 23, 26)' : 'rgb(252, 252, 255)');
    expect((await compare.locator('.rich-blog-compare-divider span').boundingBox())!.width).toBe(32);
    const chart = page.locator('[data-rich-block="chart"]');
    await chart.getByRole('button', { name: 'Before', exact: true }).click(); await expect(chart.getByRole('button', { name: 'Before', exact: true })).toHaveAttribute('aria-pressed', 'false');
    await chart.getByText('View data', { exact: true }).click(); await expect(chart.getByRole('cell', { name: '120', exact: true })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    expect((await chart.locator('.recharts-surface').boundingBox())!.width).toBeGreaterThan(250);
    await expect(chart.locator('.recharts-line-curve')).toHaveCount(1);
    const loadButton = page.getByRole('button', { name: 'Load interactive' });
    expect(await loadButton.evaluate(element => getComputedStyle(element).backgroundColor)).not.toBe('rgba(0, 0, 0, 0)');
    await expect(chart.locator('.recharts-line-curve')).toHaveCSS('stroke', theme === 'dark' ? 'rgb(255, 178, 101)' : 'rgb(239, 139, 45)');
    await page.screenshot({ path: `test-results/rich-blog-${theme}-${width}.png`, fullPage: true });
  });
}

test('interactive code stays isolated, respects theme changes, and has a print fallback', async ({ page }) => {
  await fixture(page);
  await expect(page.locator('iframe')).toHaveCount(0);
  await page.getByRole('button', { name: 'Load interactive' }).click();
  const frame = page.frameLocator('iframe');
  await expect(frame.getByText('Isolated', { exact: true })).toBeVisible();
  await expect(page.locator('body')).not.toHaveAttribute('data-escaped');
  await expect(frame.locator('body')).toHaveAttribute('data-network', 'blocked');
  await expect(page.locator('iframe')).toHaveAttribute('sandbox', 'allow-scripts');
  await frame.getByRole('slider').fill('75'); await expect(frame.locator('#result')).toHaveText('75');
  await page.getByRole('button', { name: 'Toggle theme' }).click(); await expect(frame.locator('html')).toHaveAttribute('data-theme', 'dark');
  await page.emulateMedia({ media: 'print' });
  await expect(page.locator('.rich-blog-interactive-fallback')).toBeVisible(); await expect(page.locator('iframe')).toBeHidden();
  await page.emulateMedia({ media: 'screen' }); await page.getByRole('button', { name: 'Close interactive' }).click(); await expect(page.locator('iframe')).toHaveCount(0);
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
  await page.getByRole('button', { name: 'Chart', exact: true }).click();
  const dialog = page.getByRole('dialog'); await dialog.getByLabel('Title', { exact: true }).fill('New benchmark');
  await dialog.getByLabel('Import CSV').setInputFiles({ name: 'benchmark.csv', mimeType: 'text/csv', buffer: Buffer.from('Version,Time\n1,20\n2,12') });
  await expect(dialog.getByLabel('Row 2, column 2')).toHaveValue('20'); await dialog.getByLabel('Row 2, column 2').fill('18');
  await dialog.getByRole('tab', { name: 'Preview', exact: true }).click(); await expect(dialog.locator('.rich-blog-title')).toHaveText('New benchmark');
  await dialog.getByRole('button', { name: 'Save block' }).click(); await expect(dialog).toHaveCount(0);
  await page.getByRole('button', { name: 'Save post fixture' }).click();
  const blocks = JSON.parse((await page.getByTestId('saved-json').textContent())!); expect(blocks.find((block: { title: string }) => block.title === 'New benchmark').data).toContain('1,18');
  await expect(page.getByTestId('saved-reader').getByText('New benchmark', { exact: true }).first()).toBeVisible();
});

test('admin authors comparisons and HTML demos, then edits and saves them again', async ({ page }) => {
  test.skip(!hasAdmin, 'Requires the sibling TJG-Admin checkout and dependencies.');
  await fixture(page, 'admin'); await expect(page.locator('.tiptap')).toBeVisible();
  await page.route('**/api/content/images', route => route.fulfill({ contentType: 'application/json', body: JSON.stringify({ assetRef: 'image-uploaded-1200x800-png' }) }));
  await page.getByRole('button', { name: 'Compare images', exact: true }).click();
  let dialog = page.getByRole('dialog'); await dialog.getByLabel('Title', { exact: true }).fill('New comparison');
  const before = dialog.getByRole('group', { name: 'Before image', exact: true });
  const after = dialog.getByRole('group', { name: 'After image', exact: true });
  await before.getByLabel('Upload image').setInputFiles({ name: 'before.png', mimeType: 'image/png', buffer: Buffer.from('fixture upload') });
  await expect(before.getByLabel('Existing Sanity asset reference')).toHaveValue('image-uploaded-1200x800-png');
  await before.getByLabel('Alternative text').fill('Original interface');
  await after.getByLabel('Existing Sanity asset reference').fill('image-after-1200x800-png'); await after.getByLabel('Alternative text').fill('Updated interface');
  await dialog.getByLabel('Direction').selectOption('vertical'); await dialog.getByLabel('Initial position (%)').fill('35');
  await dialog.getByRole('button', { name: 'Save block' }).click();
  await page.getByRole('button', { name: 'Interactive HTML', exact: true }).click();
  dialog = page.getByRole('dialog'); await dialog.getByLabel('Title', { exact: true }).fill('New simulation'); await dialog.getByLabel('Text explanation / fallback').fill('Explore the value with the slider.');
  await dialog.getByRole('tab', { name: 'Preview', exact: true }).click(); await dialog.getByRole('button', { name: 'Load interactive' }).click();
  await expect(dialog.frameLocator('iframe').getByRole('slider')).toBeVisible();
  await dialog.getByRole('button', { name: 'Save block' }).click();
  const compareCard = page.locator('.admin-rich-object').filter({ has: page.getByText('New comparison', { exact: true }) });
  await compareCard.getByRole('button', { name: 'Edit image comparison' }).click();
  dialog = page.getByRole('dialog'); await expect(dialog.getByLabel('Initial position (%)')).toHaveValue('35'); await dialog.getByLabel('Initial position (%)').fill('60'); await dialog.getByRole('button', { name: 'Save block' }).click();
  await page.getByRole('button', { name: 'Save post fixture' }).click();
  const blocks = JSON.parse((await page.getByTestId('saved-json').textContent())!);
  const compare = blocks.find((block: { title: string }) => block.title === 'New comparison'); expect(compare.initialPosition).toBe(60); expect(compare.orientation).toBe('vertical');
  expect(blocks.find((block: { title: string }) => block.title === 'New simulation').fallbackText).toContain('Explore');
  const saved = page.getByTestId('saved-reader').locator('[data-rich-block="imageComparison"]').filter({ hasText: 'New comparison' });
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
  await dialog.getByLabel('Data (CSV)').fill('X,A,B\n1,-5,3\n2,,4\n3,8,-2');
  for (const kind of ['bar', 'stackedBar', 'scatter', 'line']) {
    await dialog.getByLabel('Chart type').selectOption(kind); await dialog.getByRole('tab', { name: 'Preview', exact: true }).click();
    await expect(dialog.locator('.rich-blog-chart')).toBeVisible();
    expect(await dialog.locator('.rich-blog-chart').evaluate(svg => /NaN|Infinity/.test(svg.innerHTML))).toBe(false);
    if (kind === 'line') expect(await dialog.locator('.recharts-line-curve').first().getAttribute('d')).toMatch(/M[^M]+M/);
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
  await block.getByRole('button', { name: 'Copy code' }).click(); await expect(block.getByRole('status')).toHaveText('Copied');
  expect(await page.locator('html').getAttribute('data-copied')).toContain('export function renderWidget');
  expect(await page.locator('html').getAttribute('data-copied')).not.toContain('1export');
  await expect(block.locator('pre')).toHaveCSS('font-family', /Google Sans Code/);
  const token = block.locator('.rich-blog-code-token').first(); const colour = await token.evaluate(element => getComputedStyle(element).color);
  await page.getByRole('button', { name: 'Toggle theme' }).click(); await expect.poll(() => token.evaluate(element => getComputedStyle(element).color)).not.toBe(colour);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test('admin authors code blocks with keyboard tabs and preserves them on save', async ({ page }) => {
  test.skip(!hasAdmin, 'Requires the sibling TJG-Admin checkout and dependencies.');
  await fixture(page, 'admin'); await expect(page.locator('.tiptap')).toBeVisible();
  await page.getByRole('button', { name: 'Code block', exact: true }).click();
  const dialog = page.getByRole('dialog'); await dialog.getByLabel('Filename').fill('Main.kt'); await dialog.getByLabel('Language', { exact: true }).selectOption('kotlin');
  await dialog.getByLabel('Code', { exact: true }).fill('fun main() {\n  println("<script> is text")\n}');
  await dialog.getByLabel('Highlight lines (for example 1,3-5)').fill('2');
  await dialog.getByRole('tab', { name: 'Edit', exact: true }).focus(); await page.keyboard.press('ArrowRight');
  await expect(dialog.getByRole('tab', { name: 'Preview' })).toHaveAttribute('aria-selected', 'true');
  await expect(dialog.locator('.rich-blog-code')).toHaveAttribute('data-highlighted', 'true');
  await expect(dialog.getByRole('region', { name: 'Main.kt' })).toContainText('<script> is text'); await expect(dialog.locator('.rich-blog-code script')).toHaveCount(0);
  await dialog.getByRole('button', { name: 'Save block' }).click(); await page.getByRole('button', { name: 'Save post fixture' }).click();
  const blocks = JSON.parse((await page.getByTestId('saved-json').textContent())!); expect(blocks.find((block: { filename: string }) => block.filename === 'Main.kt')).toMatchObject({ _type: 'codeBlock', language: 'kotlin', highlightLines: '2' });
});

test('site accordions reuse SESL rows and support keyboard focus and expansion', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 900 }); await fixture(page, 'accordion-site');
  const first = page.getByRole('button', { name: 'Methodology' }), second = page.getByRole('button', { name: 'Additional detail' });
  await expect(first).toHaveClass(/ui-row-interactive/); await expect(first).toHaveAttribute('data-row-kind', 'action');
  await first.focus(); await page.keyboard.press('Enter'); await expect(first).toHaveAttribute('aria-expanded', 'true');
  await expect(page.getByRole('region', { name: 'Methodology' })).toContainText('example workload');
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
  const scroll = native.locator('..'); await scroll.focus(); await expect(scroll).toBeFocused();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test('admin authors tables and expandable sections and preserves them on save', async ({ page }) => {
  test.skip(!hasAdmin, 'Requires the sibling TJG-Admin checkout and dependencies.');
  await fixture(page, 'admin'); await expect(page.locator('.tiptap')).toBeVisible();
  await page.getByRole('button', { name: 'Table', exact: true }).click();
  let dialog = page.getByRole('dialog'); await dialog.getByLabel('Title', { exact: true }).fill('New compatibility table');
  await dialog.getByLabel('Data (CSV)', { exact: true }).fill('Feature,Support\nTables,Yes\nSections,Yes');
  await dialog.getByLabel('Row 2, column 2').fill('Available'); await expect(dialog.getByRole('table', { name: 'Editable data cells' })).toHaveAttribute('data-slot', 'table');
  await dialog.getByRole('button', { name: 'Save block' }).click();
  await page.getByRole('button', { name: 'Expandable sections', exact: true }).click();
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
