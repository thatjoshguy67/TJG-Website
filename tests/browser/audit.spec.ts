import { test, expect, type Page } from '@playwright/test';
import { build } from 'esbuild';
import fs from 'node:fs';
import path from 'node:path';
let fixture: string;
let fixtureStyles: string;
test.beforeAll(async () => {
 const result = await build({ entryPoints: ['tests/browser/fixtures/controls.tsx'], bundle: true, write: false, outdir: 'browser-fixture', jsx: 'automatic', platform: 'browser', loader: { '.woff': 'dataurl', '.woff2': 'dataurl', '.ttf': 'dataurl' },
   define: { 'process.env.NODE_ENV': '"production"' },
   alias: Object.fromEntries(['navigation', 'image', 'dynamic', 'link'].map(name => [`next/${name}`, path.resolve(`tests/browser/fixtures/${name}.${name === 'navigation' ? 'ts' : 'tsx'}`)])),
 });
 fixture = result.outputFiles.find(file => file.path.endsWith('.js'))!.text;
 fixtureStyles = result.outputFiles.find(file => file.path.endsWith('.css'))?.text ?? '';
});
async function controls(page: Page) {
 await page.route('**/__audit_fixture', route => route.fulfill({ contentType: 'text/html', body: '<!doctype html><html lang="en" data-theme="light" data-accent="blue"><head><meta name="viewport" content="width=device-width, initial-scale=1"><title>Controls test</title></head><body><div id="fixture"></div></body></html>' }));
 await page.goto('/__audit_fixture');
 for (const file of ['app/styles/shared.css','app/styles/ui-components.css','app/blog/blog.css']) await page.addStyleTag({ content: fs.readFileSync(file, 'utf8') });
 if (fixtureStyles) await page.addStyleTag({ content: fixtureStyles });
 await page.addScriptTag({ content: fixture });
 await expect(page.getByRole('button', { name: 'Expand image: Landscape preview' })).toBeVisible();
}
test('article lightbox supports keyboard, traps focus, restores focus and cleans up', async ({page}) => {
 await page.setViewportSize({width:390,height:844});
 await controls(page);
 const image = page.getByRole('button', { name: 'Expand image: Landscape preview' });
 await image.focus(); await page.keyboard.press('Enter');
 const dialog = page.getByRole('dialog', { name: 'Image viewer' }); await expect(dialog).toBeVisible();
 expect(await dialog.evaluate(el => { const rect=el.getBoundingClientRect(); return rect.width <= innerWidth && rect.height <= innerHeight; })).toBe(true);
 await expect(page.getByRole('button', { name: 'Close image viewer' })).toBeFocused();
 for(let i=0;i<6;i++) { await page.keyboard.press('Tab'); expect(await page.evaluate(() => Boolean(document.activeElement?.closest('dialog')))).toBe(true); }
 await page.keyboard.press('Escape'); await expect(dialog).not.toBeVisible(); await expect(image).toBeFocused();
 expect(await page.evaluate(() => document.documentElement.style.overflow)).toBe('');
 await image.press('Space'); await expect(dialog).toBeVisible();
 await page.evaluate(() => (document.querySelector('main button') as HTMLButtonElement).click());
 expect(await page.evaluate(() => document.documentElement.style.overflow)).toBe('');
});
test('article lightbox keeps navigation clear of the image and distinguishes panning from swiping', async ({page}) => {
 await page.setViewportSize({width:390,height:700});
 await controls(page);
 await page.getByRole('button', { name: 'Expand image: Landscape preview' }).click();
 const viewer = page.getByRole('dialog', { name: 'Image viewer' });
 const img = viewer.locator('.lightbox-img');
 const navigation = viewer.locator('.lightbox-navigation');
 const reset = viewer.getByRole('button', { name: 'Reset zoom' });
 await expect(img).toHaveAttribute('data-ready', 'true');
 await expect(navigation).toContainText('1 / 2');
 const bounds = (await img.boundingBox())!;
 const navBounds = (await navigation.boundingBox())!;
 expect(navBounds.y + navBounds.height).toBeLessThanOrEqual(bounds.y);
 const drag = async () => {
   await page.mouse.move(bounds.x + bounds.width / 2, bounds.y + bounds.height / 2);
   await page.mouse.down();
   await page.mouse.move(bounds.x + bounds.width / 2 - 70, bounds.y + bounds.height / 2, {steps: 5});
   await page.mouse.up();
 };
 await img.dblclick();
 await expect(reset).toHaveText('200%');
 const zoomed = (await img.boundingBox())!;
 await drag();
 await expect(navigation).toContainText('1 / 2');
 expect((await img.boundingBox())!.x).toBeLessThan(zoomed.x);
 await reset.click();
 await drag();
 await expect(navigation).toContainText('2 / 2');
 await expect(img).toHaveAttribute('data-ready', 'true');
 await viewer.getByRole('button', { name: 'Zoom in' }).click();
 await expect(reset).toHaveText('150%');
 await viewer.getByRole('button', { name: 'Next image' }).click();
 await expect(navigation).toContainText('1 / 2');
 await expect(reset).toHaveText('100%');
 await page.setViewportSize({width:740,height:340});
 await expect(img).toHaveAttribute('data-ready', 'true');
 await page.keyboard.press('+');
 await page.keyboard.press('+');
 await expect(reset).toHaveText('225%');
 const layers = await navigation.evaluate(el => {
   const {x,y,width,height} = el.getBoundingClientRect();
   return document.elementsFromPoint(x + width/2, y + height/2)
     .filter(node => node === el || node.matches('.lightbox-img')).map(node => node === el ? 'controls' : 'image');
 });
 expect(layers).toEqual(['controls', 'image']);
});
test('interactive images have compatible accessible names and roles', async ({page}) => {
 await controls(page);
 await page.addScriptTag({ path: 'node_modules/axe-core/axe.min.js' });
 const violations = await page.evaluate(async () => {
   const engine = (window as unknown as { axe: { run: (node: Document, options: unknown) => Promise<{ violations: unknown[] }> } }).axe;
   return (await engine.run(document, { runOnly: ['presentation-role-conflict', 'image-alt', 'button-name'] })).violations;
 });
 expect(violations).toEqual([]);
});
test('developer admin links use the document ID from the loaded post', async ({ page, context, baseURL }) => {
 await context.addCookies([{ name: 'ff-blog-enabled', value: 'true', url: baseURL! }]);
 const response = await page.request.get('/api/blog/posts?q=One%20UI%20Design%20Kit');
 expect(response.ok()).toBe(true);
 const { posts }: { posts: Array<{ id: string; slug: string }> } = await response.json();
 const post = posts.find(post => post.slug === 'oneui-design-kit');
 expect(post).toBeDefined();
 expect(post!.id).not.toBe(post!.slug);

 await page.goto(`/blog/${post!.slug}`);
 await page.getByRole('button', { name: 'More post options' }).click();
 const edit = page.getByRole('menuitem', { name: 'Open in TJG Admin', exact: true });
 await expect(edit).toHaveCount(0);
 await page.evaluate(() => {
   localStorage.setItem('developer-options-enabled', 'true');
   window.dispatchEvent(new Event('developer-options-changed'));
 });
 await expect(edit).toHaveAttribute('href', `https://admin.tjg.gg/content/posts/${encodeURIComponent(post!.id)}`);
});
test('comparison responds to arrow keys and exposes its value', async ({page}) => {
 await controls(page); const range = page.getByRole('slider', { name: 'Image comparison position' });
 await range.scrollIntoViewIfNeeded(); await range.focus(); await page.keyboard.press('ArrowRight');
 await expect(range).toHaveValue('51'); await expect(range).toHaveAttribute('aria-valuetext','51% before image');
});
test('server search cancels stale results and supports retry', async ({page}) => {
 await controls(page);
 const summary = (name: string) => ({ id:name, slug:name, date:'2026-01-01', title:{rendered:name}, excerpt:{rendered:'Result'}, categories:[],tags:[],featuredImageUrl:null });
 await page.route('**/api/blog/posts?*', async route => {
  const q = new URL(route.request().url()).searchParams.get('q');
  if(q==='fail') return route.fulfill({status:503,json:{error:'Unavailable'}});
  if(q==='old') await new Promise(resolve=>setTimeout(resolve,700));
  await route.fulfill({json:{posts:[summary(q || 'all')],hasMore:false}}).catch(()=>{});
 });
 const input=page.getByRole('textbox',{name:'Search blog'});
 await input.fill('old'); await page.waitForTimeout(300); await input.fill('new');
 await expect(page.locator('.body-text-blog-title')).toHaveText('new'); await page.waitForTimeout(800);
 await expect(page.locator('.body-text-blog-title')).toHaveText('new');
 await input.fill('fail'); await expect(page.getByRole('button',{name:'Retry search'})).toBeVisible();
});
test('shared preferences survive denied storage and mobile navigation stays usable', async ({page}) => {
 const errors: string[]=[]; page.on('pageerror',e=>errors.push(e.message));
 await page.addInitScript(() => { for(const key of ['localStorage','sessionStorage']) Object.defineProperty(window,key,{get(){throw new DOMException('Denied','SecurityError');},configurable:true}); });
 await page.setViewportSize({width:390,height:844}); await page.goto('/settings');
 await expect(page.getByRole('heading',{name:'Settings',exact:true})).toBeVisible();
 expect(errors).toEqual([]); expect(await page.evaluate(()=>document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});
test('blog route retains its stylesheet and responsive layouts on both editions', async ({page,context}) => {
 for(const edition of ['normal','college']) {
  await context.addCookies([{name:'ff-blog-content-edition',value:edition,url:'http://localhost:3100'}]);
  await page.goto('/blog', { waitUntil: 'domcontentloaded' });
  await expect.poll(() => page.evaluate(()=>Array.from(document.styleSheets).some(sheet=>{
   try {return Array.from(sheet.cssRules).some(rule=>rule.cssText.includes('.post-hero-card'));} catch{return false;}
  }))).toBe(true);
  await expect(page).toHaveTitle('Blog | That Josh Guy');
  if(await page.locator('.blog-index-card:visible').count()) {
    expect(await page.locator('.floating-search-anchor:visible').evaluate(el=>getComputedStyle(el).position)).toBe('fixed');
    expect(await page.locator('.blog-card-container').first().evaluate(el=>el.getBoundingClientRect().height)).toBeGreaterThan(150);
  }
  await page.setViewportSize({width:390,height:844});
  expect(await page.evaluate(()=>document.documentElement.scrollWidth <= innerWidth)).toBe(true);
 }
});
test('every accent gives readable text on filled controls',async({page})=>{
 await page.goto('/settings');
 const ratios=await page.evaluate(()=>{
  function luminance(hex:string){const nums=hex.trim().replace('#','').match(/../g)!.map(n=>parseInt(n,16)/255).map(n=>n<=.04045?n/12.92:((n+.055)/1.055)**2.4);return nums[0]*.2126+nums[1]*.7152+nums[2]*.0722;}
  return ['blue','coral','mint','lilac','mono'].map(accent=>{document.documentElement.dataset.accent=accent;const bg=getComputedStyle(document.documentElement).getPropertyValue('--accent-control');return {accent,ratio:1.05/(luminance(bg)+.05)};});
 });
 for(const {accent,ratio} of ratios) expect(ratio,accent).toBeGreaterThanOrEqual(4.5);
});

test('smooth corners survive resizing and clean up when switched off', async ({page, context}) => {
 const errors: string[] = [];
 page.on('pageerror', error => errors.push(error.message));
 await context.addCookies([{name:'ff-corner-smoothing-enabled',value:'true',url:'http://localhost:3100'}]);
 await page.goto('/settings');
 const toggle = page.locator('#corner-smoothing-toggle');
 const panel = page.locator('.panel').first();
 await expect(toggle).toBeChecked();
 await expect(panel).not.toHaveCSS('clip-path', 'none');
 await page.setViewportSize({width:390,height:844});
 await expect(panel).not.toHaveCSS('clip-path', 'none');
 expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
 await toggle.focus();
 await page.keyboard.press('Space');
 await expect(toggle).not.toBeChecked();
 await expect(panel).toHaveCSS('clip-path', 'none');
 await page.keyboard.press('Space');
 await expect(toggle).toBeChecked();
 await expect(panel).not.toHaveCSS('clip-path', 'none');
 expect(errors).toEqual([]);
});

test('article lightbox filmstrip follows the opened image and scrubs without changing zoom controls', async ({ page }) => {
 await page.setViewportSize({ width: 390, height: 760 });
 await controls(page);
 const article = page.locator('.body-text').first();
 await article.evaluate(el => {
   for (let i = 3; i <= 9; i++) {
     const img = document.createElement('img');
     img.src = '/images/preview.png';
     img.alt = 'Photo ' + i;
     el.append(img);
   }
 });
 const opener = page.getByRole('button', { name: 'Expand image: Photo 6' });
 await opener.press('Enter');
 const viewer = page.getByRole('dialog', { name: 'Image viewer' });
 const strip = viewer.getByRole('group', { name: 'Article images' });
 const buttons = strip.getByRole('button');
 await expect(buttons).toHaveCount(9);
 await expect(buttons.nth(5)).toHaveAttribute('aria-current', 'true');
 const rail = strip.locator('.oneui-film-rail');
 await expect.poll(() => rail.evaluate(el => el.scrollLeft)).toBeCloseTo(220, 0);
 await expect(viewer.locator('.lightbox-img')).toHaveAttribute('data-ready', 'true');
 await viewer.getByRole('button', { name: 'Zoom in' }).click();
 await expect(viewer.getByRole('button', { name: 'Reset zoom' })).toHaveText('150%');
 await buttons.nth(4).click();
 await expect(viewer.getByRole('button', { name: 'Reset zoom' })).toHaveText('100%');
 await buttons.nth(4).press('ArrowRight');
 await expect(buttons.nth(5)).toBeFocused();
 await expect(viewer.locator('.lightbox-navigation')).toContainText('6 / 9');
 await page.keyboard.press('Tab');
 await expect(viewer.getByRole('button', { name: 'Zoom out' })).toBeFocused();
 const box = (await rail.boundingBox())!;
 await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
 await page.mouse.down();
 await page.mouse.move(box.x + box.width / 2 - 132, box.y + box.height / 2, { steps: 8 });
 await expect(viewer.locator('.lightbox-caption')).toHaveText('Photo 9');
 await page.mouse.up();
 await viewer.getByRole('button', { name: 'Next image' }).click();
 await expect(buttons.first()).toHaveAttribute('aria-current', 'true');
 await page.keyboard.press('Escape');
 await expect(opener).toBeFocused();
 await article.evaluate(el => el.querySelectorAll('img').forEach((img, i) => { if (i) img.remove(); }));
 await page.getByRole('button', { name: 'Expand image: Landscape preview' }).click();
 await expect(viewer).toBeVisible();
 await expect(strip).toHaveCount(0);
});
