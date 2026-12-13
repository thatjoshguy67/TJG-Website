import { expect, test } from '@playwright/test';

test.beforeEach(async ({ page, context, baseURL }) => {
  await context.addCookies(['sesl-redesign', 'blog', 'corner-smoothing'].map(flag => ({
    name: `ff-${flag}-enabled`, value: 'true', url: baseURL!,
  })));
  await page.emulateMedia({ reducedMotion: 'reduce' });
});

test('the compact toolbar keeps its space through rotation and the height breakpoint', async ({ page }) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await page.goto('/settings');
  const title = page.locator('.top-app-bar-title-text');
  for (const height of [390, 441, 440, 844]) {
    await page.setViewportSize({ width: 844, height });
    await expect(title).toHaveCSS('font-size', height < 441 ? '19px' : '20px');
    await expect(page.locator('.top-app-bar')).toHaveAttribute('data-appbar-phase', height < 441 ? 'collapsed' : 'expanded');
    const first = await page.locator('.ui-subheader').first().boundingBox();
    const back = await page.locator('.top-app-bar-icon').first().boundingBox();
    expect(first!.y).toBeGreaterThan(back!.y + back!.height);
  }
  await page.setViewportSize({ width: 320, height: 640 });
  const choices = page.locator('.accent-color-selection label');
  await expect(choices).toHaveCount(5);
  expect(await choices.evaluateAll(nodes => nodes.every(el => {
    const rect = el.getBoundingClientRect();
    return rect.left >= 0 && rect.right <= innerWidth;
  }))).toBe(true);
});

test('the toolbar snaps above the first heading and lets content scroll past', async ({ page }) => {
  await page.setViewportSize({ width: 510, height: 740 });
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/settings');
  const bar = page.locator('.top-app-bar');
  await expect(bar).toHaveAttribute('data-appbar-phase', 'expanded');
  await page.evaluate(() => window.scrollTo({ top: 130, behavior: 'instant' }));
  await expect(bar).toHaveAttribute('data-appbar-phase', 'collapsed');
  await expect(bar.locator('.top-app-bar-title')).toHaveCSS('opacity', '1');
  const fade = await page.locator('.progressive-blur-overlay--top').boundingBox();
  const label = await page.locator('.ui-subheader').first().boundingBox();
  expect(label!.y).toBeGreaterThanOrEqual(fade!.y + fade!.height);
  await page.evaluate(() => window.scrollTo({ top: 350, behavior: 'instant' }));
  await expect(bar).toHaveAttribute('data-appbar-phase', 'floating');
});

test('Settings and Feature Flags slide once without a second fade on open or back', async ({ page }) => {
  await page.setViewportSize({ width: 510, height: 844 });
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.addInitScript(() => {
    localStorage.setItem('developer-options-enabled', 'true');
    document.addEventListener('animationstart', event => {
      if (!event.animationName.startsWith('sesl-slide-from-')) return;
      const root = document.documentElement;
      const edge = document.querySelector('.progressive-blur-overlay--top')!;
      const name = getComputedStyle(edge).viewTransitionName;
      const group = (id: string) => getComputedStyle(root, `::view-transition-group(${id})`);
      const fadeZ = Number(group(name).zIndex);
      if (fadeZ > 2 && fadeZ < Number(group('sesl-app-bar').zIndex) &&
          getComputedStyle(root, `::view-transition-new(${name})`).animationName === 'none') {
        root.dataset.stableFade = event.animationName;
      }
    });
    document.addEventListener('animationend', event => {
      if (event.animationName.startsWith('sesl-slide-from-')) {
        document.documentElement.dataset.lastSlide = event.animationName;
      }
    });
  });
  await page.goto('/settings');
  const hero = page.locator('.top-app-bar-hero');
  await expect(hero).toHaveCSS('animation-name', 'fadeInUp');
  for (const [selector, slide] of [
    ['a[href="/settings/feature-flags"]', 'sesl-slide-from-end'],
    ['.top-app-bar a[aria-label="Back"]', 'sesl-slide-from-start-third'],
  ]) {
    await page.locator(selector).click();
    await expect(page.locator('html')).toHaveAttribute('data-last-slide', slide);
    await expect(page.locator('html')).toHaveAttribute('data-stable-fade', slide);
    await page.waitForFunction(() => !document.documentElement.matches(':active-view-transition'));
    await expect(hero).toHaveCSS('animation-name', 'none');
    await expect(hero).toHaveCSS('opacity', '1');
  }
});

test('search slides between the tabs and the article edge without stretching the tabs', async ({ page }) => {
  await page.setViewportSize({ width: 510, height: 640 });
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/blog');
  await expect(page.locator('.floating-search-anchor')).toHaveAttribute('data-fab-state', 'closed');
  const fab = page.locator('.mobile-search-fab');
  const tabs = page.locator('.mobile-nav-tabs');
  const start = (await fab.boundingBox())!.x;
  const tabWidth = (await tabs.boundingBox())!.width;
  const end = 510 - 16 - 56;

  for (const [link, destination] of [
    [page.locator('.blog-index-card').first(), end],
    [page.locator('.top-app-bar a[aria-label="Back"]'), start],
  ] as const) {
    // The live button is already at its destination while the snapshot moves.
    const samples = await page.evaluateHandle(() => {
      const root = document.documentElement;
      const frames: { x: number; tabs?: number }[] = [];
      function sample() {
        const group = getComputedStyle(root, '::view-transition-group(sesl-search-fab)');
        if (group.transform !== 'none') {
          frames.push({
            x: new DOMMatrix(group.transform).m41,
            tabs: document.querySelector('.mobile-nav-tabs')?.getBoundingClientRect().width,
          });
        } else if (frames.length) return;
        requestAnimationFrame(sample);
      }
      requestAnimationFrame(sample);
      return frames;
    });
    await link.click();
    await expect.poll(async () => (await fab.boundingBox())?.x).toBeCloseTo(destination, 0);
    await page.waitForFunction(() => !document.documentElement.matches(':active-view-transition'));
    const frames = await samples.jsonValue();
    await samples.dispose();
    expect(frames.some(({ x }) => x > start + 1 && x < end - 1)).toBe(true);
    for (const frame of frames) {
      if (frame.tabs) expect(frame.tabs).toBeCloseTo(tabWidth, 0);
    }
  }
});

test('article Back reuses the filtered list without a spinner or another request', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  let searches = 0;
  await page.route('**/api/blog/posts?*', route => {
    searches++;
    return route.fulfill({ json: {
      posts: [{
        id: 'design-kit', slug: 'oneui-design-kit', date: '2026-01-01',
        title: { rendered: 'Saved search result' }, excerpt: { rendered: 'Design' },
        categories: [], tags: [], featuredImageUrl: null,
      }],
      hasMore: false,
    } });
  });
  await page.goto('/blog');
  await expect(page.locator('.floating-search-anchor:visible')).toHaveAttribute('data-fab-state', 'closed');
  await page.getByRole('button', { name: 'Search', exact: true }).click();
  const input = page.getByRole('textbox', { name: 'Search blog' });
  await expect(input).toBeFocused();
  await input.fill('design');
  const result = page.locator('.blog-index-card').filter({ hasText: 'Saved search result' });
  await result.click();
  const back = page.locator('.top-app-bar a[aria-label="Back"]');
  await expect(back).toBeVisible();
  const requests: string[] = [];
  page.on('request', request => {
    if (new URL(request.url()).pathname === '/blog') requests.push(request.url());
  });
  await page.evaluate(() => {
    new MutationObserver(() => {
      if (document.querySelector('.page-loading-spinner')) document.body.dataset.sawSpinner = 'true';
    }).observe(document.body, { subtree: true, childList: true });
  });
  await back.click();
  await expect(page).toHaveURL(/\/blog$/);
  await expect(result).toBeVisible();
  await expect(page.locator('.floating-search-input')).toHaveValue('design');
  await expect(page.locator('body')).not.toHaveAttribute('data-saw-spinner');
  expect(requests).toEqual([]);
  expect(searches).toBe(1);
});

test('Back on a directly opened article still leads to the blog', async ({ page }) => {
  await page.goto('/blog/oneui-design-kit');
  await page.locator('.top-app-bar a[aria-label="Back"]').click();
  await expect(page).toHaveURL(/\/blog$/);
  await expect(page.locator('.blog-posts-slide-wrapper')).toBeVisible();
});

test('returning to a visited tab and its Settings page reuses both routes', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/contact');
  await page.locator('.mobile-nav-tab[href="/blog"]').click();
  await expect(page.locator('.blog-posts-slide-wrapper')).toBeVisible();
  const requests: string[] = [];
  page.on('request', request => {
    const { pathname } = new URL(request.url());
    if (['/contact', '/settings'].includes(pathname) && !request.headers()['next-router-prefetch']) {
      requests.push(pathname);
    }
  });
  await page.locator('.mobile-nav-tab[href="/contact"]').click();
  await expect(page).toHaveURL(/\/contact$/);
  await page.locator('.top-app-bar-settings').click();
  await expect(page).toHaveURL(/\/settings\?from=%2Fcontact$/);
  const settingsURL = page.url();
  await page.locator('a[href="/settings/about"]').click();
  await expect(page).toHaveURL(/\/settings\/about$/);
  const back = page.locator('.top-app-bar a[aria-label="Back"]');
  await back.click();
  await expect(page).toHaveURL(settingsURL);
  await expect(back).toHaveAttribute('href', '/contact');
  await back.click();
  await expect(page).toHaveURL(/\/contact$/);
  expect(requests).toEqual(['/settings']);
});

for (const action of ['toolbar', 'browser']) {
  test(`Settings restores its position before the first frame of ${action} Back`, async ({ page }) => {
    await page.setViewportSize({ width: 450, height: 900 });
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.addInitScript(() => localStorage.setItem('developer-options-enabled', 'true'));
    await page.goto('/settings');
    const link = page.locator('a[href="/playground"]');
    await expect(link).toBeVisible();
    await page.evaluate(() => Promise.all(document.getAnimations()
      .filter(animation => animation instanceof CSSAnimation && animation.animationName === 'fadeInUp')
      .map(animation => animation.finished.then(() => undefined))));
    await page.evaluate(() => window.scrollTo({ top: 530, behavior: 'instant' }));
    await expect(page.locator('.top-app-bar')).toHaveAttribute('data-appbar-phase', 'floating');
    await link.click();
    await page.waitForURL('**/playground');
    await page.waitForFunction(() => !document.documentElement.matches(':active-view-transition'));
    await page.evaluate(() => window.scrollTo({ top: 1570, behavior: 'instant' }));
    await expect(page.locator('.top-app-bar')).toHaveAttribute('data-appbar-phase', 'floating');
    await page.evaluate(() => {
      const sample = () => {
        if (location.pathname !== '/settings' || !document.querySelector('a[href="/playground"]')) {
          requestAnimationFrame(sample);
          return;
        }
        document.body.dataset.firstRestoredY = String(scrollY);
      };
      requestAnimationFrame(sample);
    });
    if (action === 'toolbar') await page.locator('.top-app-bar a[aria-label="Back"]').click();
    else await page.goBack();
    await expect(page.locator('body')).toHaveAttribute('data-first-restored-y', '530');
    await page.waitForFunction(() => !document.documentElement.matches(':active-view-transition'));
    await expect(page.locator('.top-app-bar')).toHaveAttribute('data-appbar-phase', 'floating');
    expect(await page.evaluate(() => scrollY)).toBe(530);
  });
}

test('rapid presses, cancellation and reduced-motion dismissal release controls', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/playground');
  const show = page.getByRole('button', { name: 'Show Dialog' });
  await expect(show).toBeVisible();
  await expect(page.locator('.progressive-blur-overlay')).toHaveCount(2);
  await expect(page.locator('.progressive-blur-layer')).toHaveCount(0);
  const controls = page.locator('.playground-demo-centered .ui-button');
  const pressed = await controls.evaluateAll(([first, second]) => {
    for (const element of [first, second, second]) {
      for (const type of ['pointerdown', 'pointerup']) {
        element.dispatchEvent(new PointerEvent(type, { bubbles: true, isPrimary: true, button: 0 }));
      }
    }
    return [first, second].every(el => el.classList.contains('is-pressed'));
  });
  expect(pressed).toBe(true);
  await expect(page.locator('.is-pressed')).toHaveCount(0);
  await show.dispatchEvent('pointerdown', { isPrimary: true, button: 0 });
  await expect(show).toHaveClass(/is-pressed/);
  await show.dispatchEvent('pointercancel', { isPrimary: true });
  await expect(show).not.toHaveClass(/is-pressed/);
  // Touch taps in Safari don't focus buttons. Start from genuine keyboard focus.
  await show.focus();
  await show.press('Enter');
  const dialog = page.locator('dialog[open]');
  await expect(dialog).toBeVisible();
  expect(await dialog.evaluate(async el => {
    el.querySelector('button')!.click();
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    return el.isConnected;
  })).toBe(false);
  await expect(show).toBeFocused();
});

test('tablet dialog exits with a fade even if closed during entry', async ({ page }) => {
  await page.setViewportSize({ width: 900, height: 800 });
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/playground');
  await page.getByRole('button', { name: 'Show Dialog' }).click();
  const dialog = page.locator('dialog[open]');
  await expect(dialog).toHaveCSS('animation-name', 'ui-fade-in');
  const exit = await dialog.evaluate(el => new Promise<string>(resolve => {
    const observer = new MutationObserver(() => {
      observer.disconnect();
      resolve(getComputedStyle(el).animationName);
    });
    observer.observe(el, { attributes: true, attributeFilter: ['data-closing'] });
    el.querySelector('button')!.click();
  }));
  expect(exit).toBe('ui-fade-out');
  await expect(dialog).toHaveCount(0);
});

test('opaque search keeps the selected option in the popup without moving the page', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('progressiveBlur', 'false'));
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto('/blog/oneui-design-kit');
  await expect(page.locator('.post-search-anchor[data-fab-handoff]')).toHaveAttribute('data-fab-handoff', 'closed');
  await page.locator('.mobile-search-fab').click();
  const input = page.getByRole('combobox', { name: 'Search in post' });
  await expect(input).toBeFocused();
  await input.fill('design');
  const panel = page.locator('.post-search-results');
  await expect(panel.getByRole('option').nth(3)).toBeVisible();
  for (const surface of [panel, page.locator('.post-search-bar')]) {
    await expect(surface).toHaveCSS('backdrop-filter', 'none');
  }
  for (const target of ['.post-search-find-step', '.post-search-clear']) {
    await expect(page.locator(target).first()).toHaveCSS('width', '44px');
  }
  const start = await page.evaluate(() => scrollY);
  for (const key of ['ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowDown', 'ArrowDown']) {
    await input.press(key);
    await expect.poll(() => panel.evaluate(el => {
      const bounds = el.getBoundingClientRect();
      const option = el.querySelector('[aria-selected="true"]')!.getBoundingClientRect();
      return option.top >= bounds.top - 1 && option.bottom <= bounds.bottom + 1;
    })).toBe(true);
  }
  await expect(input).toHaveAttribute('aria-activedescendant', 'post-search-result-3');
  expect(await page.evaluate(() => scrollY)).toBe(start);
  await input.press('Enter');
  await expect(panel).toHaveCount(0);
});

test('glass is opt-in and respects site and system overrides', async ({ page, browserName }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/blog');
  const surfaces = page.locator('.mobile-nav-tabs, .mobile-search-fab, .floating-search-bar');
  await expect(surfaces).toHaveCount(3);
  const filters = () => surfaces.evaluateAll(nodes => nodes.map(el => getComputedStyle(el).backdropFilter));
  await expect.poll(filters).toEqual(Array(3).fill(expect.stringContaining('blur(')));
  // A near-opaque fill can hide a working filter. WebKit's still screenshots
  // omit the composited backdrop, so use video for visual comparisons.
  const fills = () => surfaces.evaluateAll(nodes => nodes.map(el => getComputedStyle(el).backgroundColor));
  const transparent = 'rgba(0, 0, 0, 0)';
  await expect.poll(fills).toEqual(Array(3).fill(transparent));
  await page.evaluate(() => { document.documentElement.dataset.progressiveBlur = 'false'; });
  await expect.poll(filters).toEqual(['none', 'none', 'none']);
  await expect.poll(fills).not.toContain(transparent);
  if (browserName === 'chromium') {
    const cdp = await page.context().newCDPSession(page);
    await cdp.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-transparency', value: 'reduce' }] });
    await page.evaluate(() => { document.documentElement.dataset.progressiveBlur = 'true'; });
    await expect.poll(filters).toEqual(['none', 'none', 'none']);
  }
});

test('home skips idle work and resumes a visible marquee', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/');
  await expect(page.locator('.home-facts-list li[data-row-kind="information"]')).toHaveCount(3);
  await expect(page.locator('.mobile-nav-indicator')).toHaveCount(0);
  const track = page.locator('.publications-marquee').first();
  await expect(track).toHaveCSS('animation-play-state', 'paused');
  await track.scrollIntoViewIfNeeded();
  await expect(track).toHaveCSS('animation-play-state', 'running');
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
  await expect(track).toHaveCSS('animation-play-state', 'paused');
  expect(await page.locator('link[rel="preload"][as="font"]').evaluateAll(links =>
    links.map(link => (link as HTMLLinkElement).href).filter(url => url.includes('_next/static')))).toEqual([]);
});

test('Blog options switch layouts without reloading articles and remember the choice', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const requests: string[] = [];
  page.on('request', request => {
    if (new URL(request.url()).pathname === '/api/blog/posts') requests.push(request.url());
  });
  await page.goto('/blog');
  const layout = page.getByRole('button', { name: 'Change blog layout' });
  const settings = page.locator('.top-app-bar-settings');
  await expect(layout).toBeVisible();
  await expect(settings).toBeVisible();
  expect((await layout.boundingBox())!.x).toBeLessThan((await settings.boundingBox())!.x);
  const cards = page.locator('.blog-index-card');
  const rows = page.locator('.blog-list-row');
  await expect(cards.first()).toBeVisible();
  const firstHref = await cards.first().getAttribute('href');
  await layout.click();
  const menu = page.getByRole('menu', { name: 'Blog layout' });
  await expect(menu.getByRole('menuitemradio')).toHaveCount(2);
  await expect(menu.getByRole('menuitem')).toHaveCount(0);
  const grid = page.getByRole('menuitemradio', { name: 'Grid' });
  const list = page.getByRole('menuitemradio', { name: 'List' });
  await expect(grid).toBeChecked();
  await list.click();
  await expect(rows.first()).toHaveAttribute('href', firstHref!);
  await expect(cards).toHaveCount(0);
  const thumbnail = rows.first().locator('.blog-list-thumbnail');
  const bounds = await thumbnail.boundingBox();
  expect(bounds!.width / bounds!.height).toBeCloseTo(16 / 9, 2);
  const corners = await thumbnail.evaluate(element => {
    const group = element.closest('.blog-post-list')!;
    const inset = element.getBoundingClientRect().left - group.getBoundingClientRect().left;
    return {
      outer: parseFloat(getComputedStyle(group).borderTopLeftRadius),
      inner: parseFloat(getComputedStyle(element).borderTopLeftRadius) + inset,
    };
  });
  expect(corners.inner).toBeCloseTo(corners.outer, 1);
  await page.setViewportSize({ width: 1280, height: 840 });
  await expect.poll(async () => (await rows.first().boundingBox())?.width ?? 0).toBeGreaterThan(500);
  await page.reload();
  await expect(rows.first()).toBeVisible();
  await layout.click();
  await expect(list).toBeChecked();
  await grid.click();
  await expect(cards.first()).toHaveAttribute('href', firstHref!);
  expect(requests).toEqual([]);
});

test('Blog options apply category and sort together across pages and article Back', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const queries: URLSearchParams[] = [];
  await page.route('**/api/blog/posts?*', route => {
    const params = new URL(route.request().url()).searchParams;
    queries.push(params);
    const first = params.get('page') === '1';
    return route.fulfill({ json: {
      posts: [{
        id: first ? 'first' : 'second', slug: first ? 'oneui-design-kit' : 'another-post',
        title: { rendered: first ? 'First result' : 'Second result' }, date: '2026-01-01',
        excerpt: { rendered: 'Article summary' }, categories: [], tags: [], featuredImageUrl: null,
      }],
      hasMore: first,
    } });
  });
  await page.goto('/blog');
  const layout = page.getByRole('button', { name: 'Change blog layout' });
  const search = page.getByRole('button', { name: 'Search', exact: true });
  const filter = page.getByRole('button', { name: /^Filter and sort/ });
  const edit = async () => {
    await filter.click();
    await expect(page.getByRole('dialog', { name: 'Filter and sort' })).toBeVisible();
  };
  await expect(search).toBeEnabled();
  await expect(filter).toHaveCount(0);
  await search.click();
  const oldest = page.getByRole('radio', { name: 'Oldest first' });
  const category = page.locator('input[name="blog-category"]').nth(1);
  await edit();
  await oldest.check();
  await page.getByRole('button', { name: 'Cancel' }).click();
  await edit();
  await expect(oldest).not.toBeChecked();
  const spacing = await category.evaluate(input => {
    const radio = input.getBoundingClientRect();
    const row = input.closest('label')!.getBoundingClientRect();
    const title = input.closest('dialog')!.querySelector('h2')!;
    const titleStart = title.getBoundingClientRect().left + parseFloat(getComputedStyle(title).paddingLeft);
    return { start: radio.left - row.left, top: radio.top - row.top, offset: radio.left - titleStart };
  });
  expect(spacing.start).toBeCloseTo(spacing.top, 1);
  expect(spacing.offset).toBeCloseTo(0, 1);
  const slug = await category.inputValue();
  await category.check();
  await oldest.check();
  expect(queries).toHaveLength(0);
  await page.getByRole('button', { name: 'Apply' }).click();
  await expect(page.locator('.blog-index-card').first()).toContainText('First result');
  await layout.click();
  await page.getByRole('menuitemradio', { name: 'List' }).click();
  await page.getByRole('button', { name: 'Load more articles' }).click();
  const rows = page.locator('.blog-list-row');
  await expect(rows).toHaveCount(2);
  await expect(rows.first().locator('.blog-list-excerpt')).toHaveText('Article summary');
  expect(queries.map(q => [q.get('page'), q.get('sort'), q.get('category')])).toEqual([
    ['1', 'oldest', slug], ['2', 'oldest', slug],
  ]);
  await rows.first().click();
  await page.locator('.top-app-bar a[aria-label="Back"]').click();
  await expect(rows).toHaveCount(2);
  await search.click();
  await edit();
  await expect(oldest).toBeChecked();
  await expect(category).toBeChecked();
  expect(queries).toHaveLength(2);

  await page.getByRole('button', { name: 'Cancel' }).click();
  await expect(filter).toBeFocused();
  await page.getByRole('button', { name: 'Clear category filter' }).click();
  await expect(rows).toHaveCount(1);
  expect(queries[2].get('sort')).toBe('oldest');
  expect(queries[2].has('category')).toBe(false);
});

test('blog search adopts text entered before hydration', async ({ page }) => {
  await page.setViewportSize({ width: 1100, height: 840 });
  let release!: () => void;
  const ready = new Promise<void>(resolve => { release = resolve; });
  await page.route('**/_next/static/**/*.js*', async route => {
    await ready;
    await route.continue();
  });
  const input = page.getByRole('textbox', { name: 'Search blog' });
  try {
    await page.goto('/blog', { waitUntil: 'commit' });
    await input.fill('design', { timeout: 5000 });
  } finally {
    release();
  }
  await expect(page.locator('.floating-search-clear')).toBeVisible();
  await expect(input).toHaveValue('design');
});

test('Desktop blog search opens the same filter and sort dialog and keeps typed text', async ({ page }) => {
  await page.setViewportSize({ width: 1100, height: 840 });
  await page.goto('/blog');
  const input = page.getByRole('textbox', { name: 'Search blog' });
  await input.fill('design');
  const filter = page.getByRole('button', { name: 'Filter and sort' });
  await filter.click();
  await page.getByRole('radio', { name: 'Title (A–Z)' }).check();
  const sorted = page.waitForRequest(request => {
    const url = new URL(request.url());
    return url.pathname === '/api/blog/posts' && url.searchParams.get('sort') === 'title';
  });
  await page.getByRole('button', { name: 'Apply' }).click();
  expect(new URL((await sorted).url()).searchParams.get('q')).toBe('design');
  await expect(input).toHaveValue('design');
  await expect(filter).toHaveAttribute('data-sorted', 'true');
});

test('Blog grid aligns mixed-length cards and reserves 16:9 for missing or broken artwork', async ({ page }) => {
  await page.setViewportSize({ width: 1100, height: 900 });
  const portrait = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="100" height="200"/>');
  const posts = [portrait, null, 'data:image/png;base64,AAAA', portrait].map((featuredImageUrl, i) => ({
    id: String(i), slug: `grid-${i}`, date: '2026-01-01', featuredImageUrl,
    title: { rendered: i === 0 ? 'A much longer article title that wraps across multiple lines in the grid' : 'Short title' },
    excerpt: { rendered: i === 0 ? 'This card also has an excerpt.' : '' },
    categories: [], tags: [],
  }));
  await page.route('**/api/blog/posts?*', route => route.fulfill({ json: { posts, hasMore: false } }));
  await page.goto('/blog');
  await page.getByRole('textbox', { name: 'Search blog' }).fill('grid');
  const cards = page.locator('.blog-post-grid .blog-card-container');
  await expect(cards).toHaveCount(posts.length);
  await expect(cards.first().locator('img')).toHaveCSS('object-fit', 'cover');
  await expect(cards.nth(1).locator('svg')).toBeVisible();
  await expect(cards.nth(2).locator('svg')).toBeVisible();
  for (const width of [1100, 700, 390]) {
    await page.setViewportSize({ width, height: 900 });
    const measurements = await cards.evaluateAll(elements => elements.map(card => {
      const image = card.querySelector('.blog-card-background')!.getBoundingClientRect();
      const bounds = card.getBoundingClientRect();
      const meta = card.querySelector('.blog-card-meta')!.getBoundingClientRect();
      return { ratio: image.width / image.height, height: bounds.height, inset: bounds.bottom - meta.bottom };
    }));
    for (const item of measurements) {
      expect(item.ratio).toBeCloseTo(16 / 9, 2);
      expect(item.inset).toBeCloseTo(measurements[0].inset, 1);
      if (width >= 700) expect(item.height).toBeCloseTo(measurements[0].height, 1);
    }
  }
});

test('the compact title releases after a short second scroll', async ({ page }) => {
  await page.setViewportSize({ width: 510, height: 740 });
  await page.goto('/settings');
  const bar = page.locator('.top-app-bar');
  await expect(bar).toHaveAttribute('data-appbar-phase', 'expanded');
  await page.evaluate(() => window.scrollTo({ top: 130, behavior: 'instant' }));
  await expect(bar).toHaveAttribute('data-appbar-phase', 'collapsed');
  await page.evaluate(() => window.scrollBy({ top: 21, behavior: 'instant' }));
  await expect(bar).toHaveAttribute('data-appbar-phase', 'floating');
  await expect(bar.locator('.top-app-bar-title')).toHaveCSS('opacity', '0');
  await expect(bar.locator('a[aria-label="Back"]')).toBeVisible();
});

test('keyboard search reveals the mobile field, preserves the query and hands back to the FAB', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/blog');
  const plate = page.locator('.floating-search-anchor');
  await expect(plate).toHaveAttribute('data-fab-state', 'closed');
  await page.keyboard.press('Control+k');
  await expect(plate).toHaveAttribute('data-fab-state', 'open');
  const input = page.getByRole('textbox', { name: 'Search blog' });
  await expect(input).toBeFocused();
  await input.fill('design');
  await input.press('Escape');
  await expect(plate).toHaveAttribute('data-fab-state', 'closed');
  await page.getByRole('button', { name: 'Search', exact: true }).click();
  await expect(input).toHaveValue('design');
});

test('split preference edits strength independently and restores the saved value', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/settings');
  const details = page.getByRole('button', { name: /^Blur effects/ });
  const toggle = page.getByRole('switch', { name: 'Blur effects' });
  await expect(toggle).toBeChecked();
  await details.click();
  const slider = page.getByRole('slider', { name: 'Strength' });
  await slider.press('Home');
  await page.getByRole('checkbox', { name: /^Adaptive blur/ }).uncheck();
  await page.getByRole('button', { name: 'Apply' }).click();
  await expect(details).toContainText('25%');
  await expect(toggle).toBeChecked();
  await page.reload();
  await expect(details).toContainText('25%');
  await details.click();
  await expect(slider).toHaveValue('25');
  await expect(page.getByRole('checkbox', { name: /^Adaptive blur/ })).not.toBeChecked();
  await slider.press('End');
  await page.getByRole('button', { name: 'Cancel' }).click();
  await expect(details).toContainText('25%');
});

test('selection in Playground can be filtered, changed with tabs and undone', async ({ page }) => {
  await page.goto('/playground');
  await page.getByRole('button', { name: 'Select options' }).click();
  const selection = page.locator('.ui-selection');
  await selection.getByRole('searchbox').fill('notif');
  await selection.getByRole('button', { name: 'Select all' }).click();
  await selection.getByRole('tab', { name: 'All' }).press('ArrowRight');
  await expect(selection.getByRole('checkbox')).toHaveCount(1);
  await selection.getByRole('button', { name: 'Remove selected' }).click();
  await expect(selection.getByRole('checkbox')).toHaveCount(2);
  await page.getByRole('button', { name: 'Undo' }).click();
  await expect(selection.getByRole('checkbox')).toHaveCount(3);
});

test('long results expose a date tip and animate layout changes only inside the list', async ({ page, browserName }) => {
  await page.setViewportSize({ width: 390, height: 760 });
  await page.route('**/api/blog/posts?*', route => route.fulfill({ json: {
    posts: Array.from({ length: 24 }, (_, i) => ({
      id: 'archive-' + i, slug: 'archive-' + i, title: { rendered: 'Archive article ' + i },
      date: '2025-08-12', excerpt: { rendered: 'Description' }, categories: [], tags: [], featuredImageUrl: null,
    })), hasMore: false,
  } }));
  await page.goto('/blog');
  await page.getByRole('button', { name: 'Search', exact: true }).click();
  const input = page.getByRole('textbox', { name: 'Search blog' });
  await input.fill('archive');
  await expect(page.locator('.blog-index-card')).toHaveCount(24);
  await input.press('Escape');
  const slider = page.getByRole('slider', { name: 'Scroll articles' });
  await slider.focus();
  await slider.press('End');
  await expect(slider).toHaveAttribute('aria-valuetext', 'August 2025');
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(100);
  await slider.press('Home');
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.getByRole('button', { name: 'Change blog layout' }).click();
  const frames = await page.evaluateHandle(() => {
    const samples: string[] = [];
    let remaining = 100;
    function sample() {
      if (document.documentElement.matches(':active-view-transition-type(sesl-list)')) {
        for (const animation of document.getAnimations()) {
          const pseudo = (animation.effect as KeyframeEffect)?.pseudoElement;
          if (pseudo?.includes('item-archive-')) samples.push(pseudo);
        }
      }
      if (!samples.length && --remaining) requestAnimationFrame(sample);
    }
    if (CSS.supports('selector(:active-view-transition-type(sesl-list))')) requestAnimationFrame(sample);
    return samples;
  });
  await page.getByRole('menuitemradio', { name: 'List' }).click();
  await expect(page.locator('.blog-list-row')).toHaveCount(24);
  if (browserName === 'chromium') await expect.poll(() => frames.evaluate(samples => samples.length)).toBeGreaterThan(0);
});

test('resetting selected overrides leaves other settings intact and supports Undo', async ({ page, context }) => {
  await page.goto('/settings/feature-flags');
  await page.getByRole('button', { name: 'Select overrides' }).click();
  const selection = page.locator('.ui-selection');
  await expect(selection.getByRole('checkbox').first()).toBeVisible();
  const before = (await context.cookies()).filter(cookie => cookie.name.startsWith('ff-'));
  await selection.getByRole('checkbox').first().check();
  await selection.getByRole('button', { name: 'Reset selected' }).click();
  const remaining = (await context.cookies()).filter(cookie => cookie.name.startsWith('ff-'));
  expect(remaining).toHaveLength(before.length - 1);
  await page.getByRole('button', { name: 'Undo' }).click();
  await expect.poll(async () => (await context.cookies()).filter(cookie => cookie.name.startsWith('ff-')).length).toBe(before.length);
});
