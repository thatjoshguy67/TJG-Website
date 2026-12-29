import { test, expect, type Locator, type Page } from '@playwright/test';
import { build } from 'esbuild';
import fs from 'node:fs';
import path from 'node:path';

let script: string;
let styles: string;
test.beforeAll(async () => {
  const bundle = await build({
    entryPoints: ['tests/browser/fixtures/blog-layout.tsx'], bundle: true, write: false,
    outdir: 'browser-fixture', jsx: 'automatic', platform: 'browser', loader: { '.woff': 'dataurl', '.woff2': 'dataurl', '.ttf': 'dataurl' },
    define: { 'process.env.NODE_ENV': '"production"' },
    alias: Object.fromEntries(['navigation', 'image', 'dynamic', 'link'].map(name =>
      [`next/${name}`, path.resolve(`tests/browser/fixtures/${name}.${name === 'navigation' ? 'ts' : 'tsx'}`)])),
  });
  script = bundle.outputFiles.find(file => file.path.endsWith('.js'))!.text;
  styles = bundle.outputFiles.find(file => file.path.endsWith('.css'))?.text ?? '';
});

async function fixture(page: Page, mode = 'post') {
  await page.route('**/__blog_layout?*', route => route.fulfill({ contentType: 'text/html', body:
    '<!doctype html><html data-theme="light"><body class="nav-collapsed"><div id="fixture"></div></body></html>' }));
  await page.goto(`/__blog_layout?${mode}`);
  for (const file of ['app/styles/shared.css', 'app/globals.css', 'app/blog/blog.css']) {
    await page.addStyleTag({ content: fs.readFileSync(file, 'utf8').replace(/@import[^;]+;/g, '') });
  }
  await page.addStyleTag({ content: styles });
  await page.addScriptTag({ content: script });
  if (mode === 'long-post' || mode === 'lookahead' || mode === 'wide-gallery') return;
  await expect(page.locator('.native-slideshow__img')).toHaveCount(3);
  await expect.poll(() => page.locator('.native-slideshow__img').evaluateAll(images =>
    images.every(image => (image as HTMLImageElement).naturalWidth > 0))).toBe(true);
}

for (const mode of ['post', 'index']) {
  test(`${mode} search stays in place when navigation opens or changes width`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.setViewportSize({ width: 1440, height: 900 });
    await fixture(page, mode);
    const bar = page.locator(mode === 'post' ? '.post-search-bar' : '.floating-search-bar');
    const initial = await bar.boundingBox();
    for (const state of ['', 'sidebar-custom-width', 'nav-collapsed']) {
      await page.evaluate(state => {
        document.body.className = state;
        document.body.style.setProperty('--sidebar-content-offset', '480px');
      }, state);
      const current = await bar.boundingBox();
      expect(current!.x).toBeCloseTo(initial!.x, 0);
      expect(current!.width).toBeCloseTo(initial!.width, 0);
    }
  });
}

for (const width of [320, 390, 600]) {
  test(`mobile search opens from a left icon and collapses back at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await fixture(page);
    const open = page.getByRole('button', { name: 'Open post search' });
    const input = page.getByRole('combobox', { name: 'Search in post' });
    const bar = page.locator('.post-search-bar');
    await expect(bar).toHaveCSS('width', '56px');
    expect((await bar.boundingBox())!.x).toBeCloseTo(16, 0);
    await expect(input).toHaveCSS('opacity', '0');
    // Keyboard focus on the trigger must not hide it before it is activated.
    await open.focus();
    await expect(open).toBeVisible();
    await expect(bar).toHaveCSS('width', '56px');
    await page.keyboard.press('Enter');
    await expect(input).toBeFocused();
    await expect(bar).toHaveCSS('width', `${width - 32}px`);
    await input.fill('searchable');
    await expect(page.locator('.post-search-results')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(bar).toHaveCSS('width', '56px');
    await expect(open).toBeVisible();
    expect((await bar.boundingBox())!.x).toBeCloseTo(16, 0);
    await open.click();
    await expect(input).toBeFocused();
    await expect(input).toHaveValue('searchable');
    await expect(bar).toHaveCSS('width', `${width - 32}px`);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  });
}

test('mobile input waits for expansion and cancels pending focus when dismissed', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 900 });
  await fixture(page);
  const bar = page.locator('.post-search-bar');
  const open = page.getByRole('button', { name: 'Open post search' });
  const input = page.getByRole('combobox', { name: 'Search in post' });
  await expect(bar).toHaveCSS('width', '56px');
  await expect(bar).toHaveCSS('backdrop-filter', 'blur(32px) saturate(1.25)');
  // Pause the real width transition so focus timing is checked independently of speed.
  await open.evaluate(el => { (el as HTMLElement).click(); });
  await bar.evaluate(el => {
    getComputedStyle(el).width;
    const animation = el.getAnimations().find(animation => (animation as CSSTransition).transitionProperty === 'width')!;
    (el as HTMLElement & { widthAnimation: Animation }).widthAnimation = animation;
    animation.pause();
  });
  await expect(input).not.toBeFocused();
  await bar.evaluate(el => {
    const animation = (el as HTMLElement & { widthAnimation: Animation }).widthAnimation;
    if (animation.effect!.getTiming().duration !== 250) throw new Error('Expansion must take 250ms');
    animation.currentTime = 125;
  });
  const midway = (await bar.boundingBox())!.width;
  expect(midway).toBeGreaterThan(56);
  expect(midway).toBeLessThan(358);
  await expect(input).not.toBeFocused();
  await bar.evaluate(el => { (el as HTMLElement & { widthAnimation: Animation }).widthAnimation.finish(); });
  await expect(input).toBeFocused();
  await expect(bar).toHaveCSS('width', '358px');
  await page.keyboard.press('Escape');
  await expect(bar).toHaveCSS('width', '56px');
  await open.evaluate(el => { (el as HTMLElement).click(); });
  await bar.evaluate(el => {
    getComputedStyle(el).width;
    const animation = el.getAnimations().find(animation => (animation as CSSTransition).transitionProperty === 'width')!;
    (el as HTMLElement & { widthAnimation: Animation }).widthAnimation = animation;
    animation.pause();
  });
  await page.keyboard.press('Escape');
  await bar.evaluate(el => { for (const animation of el.getAnimations()) animation.finish(); });
  await expect(input).not.toBeFocused();
  await expect(bar).toHaveCSS('width', '56px');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await open.click();
  await expect(input).toBeFocused();
  await expect(bar).toHaveCSS('width', '358px');
});

test('mobile toolbar follows keyboard resize, viewport pan, and dismissal', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 900 });
  await page.addInitScript(() => {
    Object.defineProperty(window, 'visualViewport', { configurable: true, value:
      Object.assign(new EventTarget(), { height: innerHeight, width: innerWidth, offsetTop: 0, offsetLeft: 0, scale: 1 }) });
  });
  await fixture(page);
  const bar = page.locator('.post-search-bar');
  const input = page.getByRole('combobox', { name: 'Search in post' });
  await page.getByRole('button', { name: 'Open post search' }).click();
  await expect(input).toBeFocused();
  for (const [height, offsetTop] of [[560, 0], [480, 40], [520, 20]]) {
    await page.evaluate(({ height, offsetTop }) => {
      Object.assign(window.visualViewport!, { height, offsetTop });
      window.visualViewport!.dispatchEvent(new Event('resize'));
      window.visualViewport!.dispatchEvent(new Event('scroll'));
    }, { height, offsetTop });
    await expect.poll(async () => {
      const rect = (await bar.boundingBox())!;
      return Math.round(rect.y + rect.height);
    }).toBe(height + offsetTop - 8);
    await expect(input).toBeFocused();
  }
  await input.fill('searchable');
  const results = page.locator('.post-search-results');
  await expect(results).toBeVisible();
  const panel = (await results.boundingBox())!;
  expect(panel.y).toBeGreaterThanOrEqual(20);
  expect(panel.y + panel.height).toBeLessThan((await bar.boundingBox())!.y);
  await page.keyboard.press('Escape');
  await page.evaluate(() => {
    Object.assign(window.visualViewport!, { height: innerHeight, offsetTop: 0 });
    window.visualViewport!.dispatchEvent(new Event('resize'));
  });
  await expect(bar).toHaveCSS('width', '56px');
  await expect.poll(async () => {
    const rect = (await bar.boundingBox())!;
    return Math.round(rect.y + rect.height);
  }).toBe(876);
  // A browser that resizes both viewports must not lift the toolbar twice.
  await page.setViewportSize({ width: 390, height: 560 });
  await page.evaluate(() => {
    Object.assign(window.visualViewport!, { height: innerHeight, offsetTop: 0 });
    window.visualViewport!.dispatchEvent(new Event('resize'));
  });
  await expect.poll(async () => {
    const rect = (await bar.boundingBox())!;
    return Math.round(rect.y + rect.height);
  }).toBe(536);
});

test('search keeps its glass blur across desktop and mobile states', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await fixture(page);
  const bar = page.locator('.post-search-bar');
  const input = page.getByRole('combobox', { name: 'Search in post' });
  for (const theme of ['light', 'dark']) {
    await page.locator('html').evaluate((el, theme) => { el.dataset.theme = theme; }, theme);
    await expect(bar).toHaveCSS('backdrop-filter', 'blur(24px)');
    await input.focus();
    await expect(bar).toHaveCSS('backdrop-filter', 'blur(24px)');
    await input.blur();
  }
  await page.setViewportSize({ width: 390, height: 900 });
  await expect(bar).toHaveCSS('backdrop-filter', 'blur(32px) saturate(1.25)');
  await page.getByRole('button', { name: 'Open post search' }).click();
  await expect(input).toBeFocused();
  await expect(bar).toHaveCSS('backdrop-filter', 'blur(24px)');
});

test('shortcut chip tracks search focus', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await fixture(page);
  const chip = page.locator('.post-search-bar kbd');
  await expect(chip).toHaveAttribute('data-state', 'ready');
  await expect.poll(() => chip.evaluate(el => {
    const border = el.parentElement!.querySelector('svg[style*="absolute"]')!;
    return Math.abs(el.getBoundingClientRect().x - border.getBoundingClientRect().x);
  })).toBeLessThan(1);
  await page.keyboard.press('Meta+k');
  await expect(chip).toHaveText('Esc');
  await expect(page.getByRole('combobox')).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(chip).not.toHaveText('Esc');
});

test('[ and ] step between the article\'s H1 sections', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await fixture(page);
  await page.addStyleTag({ content: '.main-content { padding-bottom: 100vh !important; transition: none !important; }' });
  await page.locator('.body-text').first().evaluate(el => {
    el.innerHTML = `<p>Introduction</p>
      <div style="height:400px"></div><h2 class="content-heading-h1">First section</h2>
      <div style="height:400px"></div><h2 class="content-heading-h2">Subheading</h2>
      <div style="height:400px"></div><h2 class="content-heading-h1">Second section</h2>`;
  });
  const top = (name: string) => page.getByRole('heading', { name, exact: true }).evaluate(el => el.getBoundingClientRect().top);
  await page.keyboard.press(']');
  await expect.poll(() => top('First section')).toBeCloseTo(104, 0);
  await page.keyboard.press(']');
  await expect.poll(() => top('Second section')).toBeCloseTo(104, 0);
  await page.keyboard.press('[');
  await expect.poll(() => top('First section')).toBeCloseTo(104, 0);
  await page.keyboard.press('[');
  await expect.poll(() => page.evaluate(() => scrollY)).toBe(0);
});

for (const width of [390, 1440]) {
  test(`multi-browse masks, focus and navigation at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await fixture(page);
    const viewport = page.getByRole('region', { name: 'Image slideshow' });
    const controls = page.locator('.native-slideshow__indicators');
    await expect(controls).toHaveAttribute('aria-label', 'Image 1 of 3');
    await expect(controls).toBeVisible({ visible: width >= 700 });
    if (width >= 700) {
      const row = (await controls.boundingBox())!;
      const dots = (await controls.locator('.native-slideshow__dots').boundingBox())!;
      const previous = (await controls.getByRole('button', { name: 'Previous image' }).boundingBox())!;
      const next = (await controls.getByRole('button', { name: 'Next image' }).boundingBox())!;
      expect(dots.x + dots.width / 2).toBeCloseTo(row.x + row.width / 2, 0);
      expect(dots.x - previous.x - previous.width).toBeCloseTo(8, 0);
      expect(next.x - dots.x - dots.width).toBeCloseTo(8, 0);
    }
    const masks = await viewport.locator('.native-slideshow__slide').evaluateAll(slides => slides.map(slide => {
      const rect = slide.getBoundingClientRect();
      const mask = getComputedStyle(slide).clipPath;
      const cut = Number(mask.match(/inset\(0px ([\d.]+)px/)?.[1] ?? 0);
      return { left: rect.left + cut, right: rect.right - cut, width: rect.width - 2 * cut, mask };
    }));
    const bounds = (await viewport.boundingBox())!;
    const column = (await page.locator('main > .body-text').boundingBox())!;
    expect(bounds.x).toBeCloseTo(column.x, 0);
    expect(bounds.width).toBeCloseTo(column.width, 0);
    expect(masks[2].width).toBeGreaterThanOrEqual(39.95);
    expect(masks[2].width).toBeLessThanOrEqual(56.05);
    expect(masks[0].left).toBeCloseTo(bounds.x, 0);
    expect(masks[2].right).toBeCloseTo(bounds.x + bounds.width, 0);
    for (let i = 1; i < masks.length; i++) {
      expect(masks[i].width).toBeLessThan(masks[i - 1].width);
      expect(masks[i].left - masks[i - 1].right).toBeCloseTo(8, 0);
      expect(masks[i].mask).toContain('round 28px');
    }
    await viewport.focus();
    await expect(viewport).toHaveCSS('outline-style', 'solid');
    await page.keyboard.press('ArrowRight');
    await expect(controls).toHaveAttribute('aria-label', 'Image 2 of 3');
    await page.keyboard.press('ArrowLeft');
    await expect.poll(() => viewport.evaluate(el => el.scrollLeft)).toBe(0);
    if (width >= 700) await controls.getByRole('button', { name: 'Show image 3' }).click();
    else await viewport.evaluate(el => { el.scrollLeft = el.scrollWidth; });
    await expect(controls).toHaveAttribute('aria-label', 'Image 3 of 3');
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  });
}

test('height-capped article images keep their visible corners inside the rounded element', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 600 });
  await fixture(page);
  const picture = page.getByRole('img', { name: 'Height capped image' });
  await picture.scrollIntoViewIfNeeded();
  await expect.poll(() => picture.evaluate(el => (el as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
  const size = await picture.evaluate(el => {
    const img = el as HTMLImageElement;
    const rect = img.getBoundingClientRect();
    return { ratio: rect.width / rect.height, naturalRatio: img.naturalWidth / img.naturalHeight, height: rect.height };
  });
  expect(size.ratio).toBeCloseTo(size.naturalRatio, 2);
  expect(size.height).toBeLessThanOrEqual(420);
  const gutters = await picture.evaluate(el => {
    const image = el.getBoundingClientRect();
    const figure = el.closest('figure')!.getBoundingClientRect();
    return { left: image.left - figure.left, right: figure.right - image.right };
  });
  expect(gutters.left).toBeGreaterThanOrEqual(0);
  expect(gutters.left).toBeCloseTo(gutters.right, 0);
  await expect(picture).toHaveCSS('border-top-left-radius', '28px');
  await expect(page.locator('.wp-block-video video')).toHaveCSS('border-top-left-radius', '28px');
  await expect(page.locator('.native-slideshow__slide').first()).toHaveCSS('clip-path', /round/);
});

for (const mode of ['index', 'post']) {
  test(`${mode} search does not double-count moving browser controls above the keyboard`, async ({ page }) => {
    await page.setViewportSize({width: 430, height: 800});
    await page.addInitScript(() => {
      Object.defineProperty(window, 'visualViewport', { configurable: true, value:
        Object.assign(new EventTarget(), { height: innerHeight, width: innerWidth, offsetTop: 0, scale: 1 }) });
    });
    await fixture(page, mode);
    const anchor = page.locator(mode === 'post' ? '.post-search-anchor' : '.floating-search-anchor');
    if (mode === 'post') await page.getByRole('button', { name: 'Open post search' }).click();
    await anchor.locator('input').focus();
    for (const [lift, height, offsetTop] of [[56, 380, 0], [32, 350, 20], [0, 424, 0]]) {
      await anchor.evaluate((control, {lift, height, offsetTop}) => {
        // Simulate a fixed containing edge above innerHeight as browser UI changes.
        control.style.translate = '0 -' + lift + 'px';
        Object.assign(window.visualViewport!, { height, offsetTop });
        window.visualViewport!.dispatchEvent(new Event('resize'));
      }, {lift, height, offsetTop});
      await expect.poll(() => anchor.evaluate(el => Math.round(el.getBoundingClientRect().bottom)))
        .toBe(height + offsetTop - 8);
    }
    // Chrome's bottom toolbar retracts after the keyboard resize. Simulate
    // the late change to the fixed bottom edge without another resize event.
    await anchor.evaluate(control => { control.style.marginBottom = '48px'; });
    expect(await anchor.evaluate(el => Math.round(el.getBoundingClientRect().bottom))).toBe(416);
    await anchor.evaluate(control => {
      control.style.removeProperty('margin-bottom');
      Object.assign(window.visualViewport!, { height: 472 });
    });
    await expect.poll(() => anchor.evaluate(el => Math.round(el.getBoundingClientRect().bottom))).toBe(464);
    await page.evaluate(() => {
      Object.assign(window.visualViewport!, {height:innerHeight, offsetTop:0});
      window.visualViewport!.dispatchEvent(new Event('resize'));
    });
    await expect.poll(() => anchor.evaluate(el => el.style.bottom)).toBe('');
    await expect.poll(() => anchor.evaluate(el => el.style.top)).toBe('');
  });
}

test('turning blur off gives the back button and action group solid surfaces', async ({ page }) => {
  await fixture(page);
  for (const name of ['sesl-tokens', 'sesl-skin']) {
    await page.addStyleTag({ content: fs.readFileSync('app/styles/' + name + '.css', 'utf8') });
  }
  await page.evaluate(() => {
    document.documentElement.dataset.seslRedesign = '';
    document.documentElement.dataset.progressiveBlur = 'false';
    document.body.insertAdjacentHTML('beforeend', `<div class="top-app-bar" data-appbar-phase="collapsed">
      <div class="top-app-bar-container"><button class="top-app-bar-icon">Back</button>
        <div class="top-app-bar-actions"><div class="top-app-bar-action-group"><button class="top-app-bar-icon">Refresh</button></div></div>
      </div></div>`);
  });
  for (const phase of ['collapsed', 'floating']) {
    await page.locator('.top-app-bar').evaluate((bar, phase) => bar.setAttribute('data-appbar-phase', phase), phase);
    for (const control of ['.top-app-bar-container > .top-app-bar-icon', '.top-app-bar-action-group']) {
      await expect(page.locator(control)).toHaveCSS('background-color', /^rgb\(/);
      await expect(page.locator(control)).toHaveCSS('backdrop-filter', 'none');
    }
  }
  await expect(page.locator('.top-app-bar-action-group .top-app-bar-icon')).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
  await page.evaluate(() => { document.documentElement.dataset.progressiveBlur = 'true'; });
  await expect(page.locator('.top-app-bar-action-group')).toHaveCSS('backdrop-filter', /blur/);
});

test('long articles stay unclipped while nested controls retain smooth corners', async ({ page }) => {
  await fixture(page, 'long-post');
  await expect(page.locator('.blog-button')).toHaveCSS('clip-path', /^path/);
  const panel = page.locator('.post-reading-content > .panel');
  await expect(panel).toHaveCSS('clip-path', 'none');
  for (const index of [180, 248, 25]) {
    const paragraph = panel.locator('p').nth(index);
    await paragraph.evaluate(node => node.scrollIntoView({ behavior: 'instant', block: 'center' }));
    await expect(paragraph).toBeInViewport();
    expect(await paragraph.evaluate(node => document.elementFromPoint(innerWidth / 2, innerHeight / 2) === node)).toBe(true);
  }
});

for (const saveData of [false, true]) {
  test(`article image lookahead respects distance and Save-Data (${saveData})`, async ({ page }) => {
    await page.addInitScript(value => Object.defineProperty(navigator, 'connection', { value: { saveData: value } }), saveData);
    const requests: string[] = [];
    await page.route('**/lookahead/*.svg', route => {
      requests.push(path.basename(route.request().url()));
      return route.fulfill({ contentType: 'image/svg+xml', body: '<svg xmlns="http://www.w3.org/2000/svg" width="800" height="400"/>' });
    });
    await fixture(page, 'lookahead');
    const near = page.getByAltText('near');
    const far = page.getByAltText('far');
    await expect(near).toHaveAttribute('decoding', 'async');
    if (saveData) {
      await near.scrollIntoViewIfNeeded();
      await expect.poll(() => requests).toEqual(['near.svg']);
      await expect(near).toHaveAttribute('loading', 'lazy');
    } else {
      await expect.poll(() => requests).toEqual(['near.svg']);
      await expect(near).not.toBeInViewport();
      await expect(near).toHaveAttribute('loading', 'eager');
      await page.setViewportSize({width: 390, height: 844});
      await expect.poll(() => near.evaluate(img => parseInt((img as HTMLImageElement).sizes) - Math.ceil(img.getBoundingClientRect().width))).toBe(0);
    }
    await expect(far).toHaveAttribute('loading', 'lazy');
    await expect(far).toHaveCSS('background-image', /data:image\/webp/);
    await expect(near).toHaveCSS('background-image', 'none');
    if (!saveData) {
      await near.scrollIntoViewIfNeeded();
      await expect.poll(() => requests).toEqual(['near.svg', 'far.svg']);
      await expect(far).not.toBeInViewport();
    }
  });
}

test('quotes and list markers keep usable space on narrow screens', async ({ page }) => {
  await fixture(page);
  await page.locator('main').evaluate(main => {
    main.classList.add('post-reader');
    main.querySelector('.body-text')!.insertAdjacentHTML('beforeend',
      '<div class="article-fragment"><ul class="wp-block-list"><li>List item with wrapping text<ul><li>Nested</li></ul></li></ul>' +
      '<blockquote class="wp-block-quote"><p>Quotation</p><cite>Author</cite></blockquote></div>');
  });
  for (const width of [320, 390, 577, 1075]) {
    await page.setViewportSize({ width, height: 850 });
    const quote = page.locator('.wp-block-quote');
    const inset = width >= 700 ? 50 : Math.max(12, Math.min(20, width * .035));
    const box = (await quote.boundingBox())!;
    for (const part of ['p', 'cite']) {
      const text = (await quote.locator(part).boundingBox())!;
      expect(text.x - box.x).toBeCloseTo(inset, 0);
      expect(box.width - text.width).toBeCloseTo(2 * inset, 0);
    }
    for (const list of await page.locator('.article-fragment ul').all()) {
      const delta = (await list.locator(':scope > li').boundingBox())!.x - (await list.boundingBox())!.x;
      expect(delta).toBeGreaterThanOrEqual(16);
      expect(delta).toBeLessThan(25);
    }
  }
});

test('multi-browse keeps every photo accessible when resizing the reader', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.setViewportSize({ width: 1440, height: 850 });
  await fixture(page, 'wide-gallery');
  const viewport = page.getByRole('region', { name: 'Image slideshow' });
  const large = viewport.locator('[data-large]:visible');
  await expect(large).toHaveCount(2);
  const items = viewport.locator('[data-slide-index]:visible');
  await expect(items).toHaveCount(4);
  const widths = await items.evaluateAll(elements => elements.map(element => {
    const cut = Number(getComputedStyle(element).clipPath.match(/inset\(0px ([\d.]+)px/)?.[1] ?? 0);
    return element.getBoundingClientRect().width - 2 * cut;
  }));
  expect(widths[0]).toBeCloseTo(widths[1], 1);
  expect(widths[1]).toBeGreaterThan(widths[2]);
  expect(widths[2]).toBeGreaterThan(widths[3]);
  expect(widths[3]).toBeCloseTo(56, 0);
  await page.getByRole('button', { name: 'Show image 6' }).click();
  await expect(large.last()).toHaveAttribute('aria-current', 'true');
  await page.setViewportSize({ width: 390, height: 850 });
  await expect(large).toHaveCount(1);
  await expect(large).toHaveAttribute('aria-label', 'Slide 6 of 6');
  await viewport.press('ArrowLeft');
  await expect(large).toHaveAttribute('aria-label', 'Slide 5 of 6');
  await page.setViewportSize({ width: 1440, height: 850 });
  await expect(viewport.locator('[data-large][aria-current=true]')).toHaveAttribute('aria-label', 'Slide 5 of 6');
});

test('legacy image rows crop uniformly and callout icons align with the first line', async ({ page }) => {
  await fixture(page);
  await page.locator('main').evaluate(main => {
    main.classList.add('post-reader');
    const icon = '<span><svg viewBox="0 0 24 24"></svg></span>';
    main.querySelector('.body-text')!.insertAdjacentHTML('beforeend',
      '<section id="photos" style="display:flex;gap:1rem;padding:0.5rem 0 1rem">' +
      [150, 90, 120].map(height => `<figure><img width="200" height="${height}" alt=""></figure>`).join('') +
      '</section><aside class="blog-callout">' + icon + '<p>Body only</p></aside>' +
      '<aside class="blog-callout">' + icon + '<strong>Title</strong><p>Details</p></aside>');
  });
  for (const width of [1090, 390]) {
    await page.setViewportSize({ width, height: 850 });
    const photos = page.locator('#photos img');
    const [first, second, third] = await photos.evaluateAll(items => items.map(item => item.getBoundingClientRect()));
    expect(second.x - (width === 390 ? first.x : first.right)).toBeCloseTo(width === 390 ? 0 : 8, 0);
    expect(third.x - second.right).toBeCloseTo(8, 0);
    expect(third.height).toBeCloseTo(second.height, 0);
    expect(second.top - first.top).toBeCloseTo(width === 390 ? first.height + 8 : 0, 0);
    await expect(photos.nth(1)).toHaveCSS('object-fit', 'cover');
    await expect(photos.nth(1)).toHaveCSS('border-radius', '16px');
    for (const card of await page.locator('.blog-callout').all()) {
      const [icon, label, body] = await card.locator(':scope > *').evaluateAll(items => items.map(item => item.getBoundingClientRect()));
      expect(label.y).toBeCloseTo(icon.y, 0);
      expect(label.x - icon.right).toBeCloseTo(12, 0);
      if (body) expect(body.x).toBeCloseTo(label.x, 0);
    }
  }
});
