import { expect, test } from '@playwright/test';
import sharp from 'sharp';

test.beforeEach(async ({ page, context, baseURL }) => {
  await context.addCookies(['sesl-redesign', 'blog', 'corner-smoothing'].map(flag => ({
    name: `ff-${flag}-enabled`, value: 'true', url: baseURL!,
  })));
  await page.emulateMedia({ reducedMotion: 'reduce' });
});

test('narrow Settings rows wrap text beside the switch', async ({ page }) => {
  await page.goto('/settings');
  const row = page.locator('label[for="button-shapes"]');
  await expect(row).toBeVisible();
  for (const width of [390, 360, 320]) {
    await page.setViewportSize({ width, height: 800 });
    for (const size of [16, 22]) {
      await page.evaluate(px => document.documentElement.style.setProperty('font-size', px + 'px', 'important'), size);
      const aligned = await page.locator('label[data-row-kind="switch"]').evaluateAll(rows => rows.every(el => {
        const text = el.querySelector('.ui-row-content')!.getBoundingClientRect();
        const toggle = el.querySelector('.ui-switch-indicator')!.getBoundingClientRect();
        return text.right <= toggle.left && toggle.right <= el.getBoundingClientRect().right &&
          Math.abs(text.y + text.height / 2 - toggle.y - toggle.height / 2) < 1;
      }));
      expect(aligned, `${width}px viewport, ${size}px text`).toBe(true);
    }
  }
  const input = row.locator('input');
  const checked = await input.isChecked();
  await row.locator('.ui-row-title').click();
  await expect(input).toBeChecked({ checked: !checked });
});

test('narrow Feature flags rows keep switches, reset and selection beside the text', async ({ page }) => {
  await page.goto('/settings/feature-flags');
  const rows = page.locator('.feature-flags .ui-row:has(.ui-switch)');
  await expect(rows.first()).toBeVisible();
  for (const width of [390, 360, 320]) {
    await page.setViewportSize({ width, height: 800 });
    for (const size of [16, 22]) {
      await page.evaluate(px => document.documentElement.style.setProperty('font-size', px + 'px', 'important'), size);
      const misplaced = await rows.evaluateAll(items => items.filter(row => {
        const text = row.querySelector('.ui-row-content')!.getBoundingClientRect();
        const reset = row.querySelector('.ui-clear')!.getBoundingClientRect();
        const toggle = row.querySelector('.ui-switch-indicator')!.getBoundingClientRect();
        return reset.left < text.right || toggle.right > row.getBoundingClientRect().right ||
          Math.abs(text.y + text.height / 2 - toggle.y - toggle.height / 2) > 1;
      }).map(row => row.querySelector('.ui-row-title')!.textContent));
      expect(misplaced, `${width}px viewport, ${size}px text`).toEqual([]);
    }
  }
  await page.getByRole('button', { name: 'Select overrides' }).click();
  const check = page.locator('.feature-flags .ui-row-trailing .ui-compound').first();
  await expect(check).toBeVisible();
  expect(await check.evaluate(el => el.getBoundingClientRect().left >=
    el.closest('.ui-row')!.querySelector('.ui-row-content')!.getBoundingClientRect().right)).toBe(true);
});

test('corner smoothing follows the Settings switch and preview sizes', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto('/settings');
  const preview = page.locator('.theme-card-preview').first();
  await expect(preview).toHaveCSS('clip-path', /^path\(/);
  const original = await preview.evaluate(el => getComputedStyle(el).clipPath);
  const toggle = page.locator('#corner-smoothing-toggle');
  await toggle.press('Space');
  await expect(preview).toHaveCSS('clip-path', 'none');
  await expect(page.locator('[data-slot="smooth-corners"]')).toHaveCount(0);
  await toggle.press('Space');
  await expect(preview).toHaveCSS('clip-path', original);
  await page.setViewportSize({ width: 820, height: 900 });
  await expect(page.locator('.sidebar-toggle')).toHaveCSS('clip-path', /^path\(/);
  await expect(page.locator('.desktop-nav-core-tab').first()).toHaveCSS('clip-path', /^path\(/);
  await expect(preview).not.toHaveCSS('clip-path', original);
  await expect(preview).toHaveCSS('clip-path', /^path\(/);
  await page.getByRole('button', { name: /^Blur effects/ }).click();
  await expect(page.locator('dialog[open] .ui-blur-preview')).toHaveCSS('clip-path', /^path\(/);
});

test('home cards and facts take their corner paths from CSS', async ({ page, context, baseURL }) => {
  await context.addCookies(['projects', 'popular-stories'].map(flag => ({
    name: `ff-${flag}-enabled`, value: 'true', url: baseURL!,
  })));
  await page.goto('/');
  await expect(page.locator('.home-facts-list')).toHaveCSS('clip-path', /^path\(/);
  for (const selector of ['.story-card', '.project-app-card']) {
    const card = page.locator(selector).first();
    await expect(card).toHaveCSS('clip-path', /^path\(/);
    const original = await card.evaluate(el => getComputedStyle(el).clipPath);
    await card.evaluate(el => el.style.borderRadius = '10px');
    await expect(card).not.toHaveCSS('clip-path', original);
    await expect(card).toHaveCSS('clip-path', /^path\(/);
    await card.evaluate(el => el.style.borderRadius = '50%');
    await expect(card).toHaveCSS('clip-path', 'none');
    await card.evaluate(el => el.style.removeProperty('border-radius'));
    await expect(card).toHaveCSS('clip-path', original);
  }
});

test('home story and project cards lift and zoom only with hover and motion enabled', async ({ page, context, baseURL }) => {
  await context.addCookies(['projects', 'popular-stories'].map(flag => ({
    name: `ff-${flag}-enabled`, value: 'true', url: baseURL!,
  })));
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/');
  const canHover = await page.evaluate(() => matchMedia('(hover: hover)').matches);
  for (const selector of ['.story-card', '.project-app-card']) {
    const wrapper = page.locator(`.home-hover-card:has(> ${selector})`).first();
    const image = wrapper.locator('.story-card-image, .design-project-image');
    await wrapper.hover();
    if (canHover) {
      await expect(wrapper).toHaveCSS('transform', 'matrix(1, 0, 0, 1, 0, -4)');
      await expect(image).toHaveCSS('transform', 'matrix(1.025, 0, 0, 1.025, 0, 0)');
      await page.emulateMedia({ reducedMotion: 'reduce' });
    }
    await expect(wrapper).toHaveCSS('transform', 'none');
    await expect(image).toHaveCSS('transform', 'none');
    await page.mouse.move(0, 0);
    await page.emulateMedia({ reducedMotion: 'no-preference' });
  }
});

test('corner smoothing follows expansion and skips full capsules', async ({ page }) => {
  await page.goto('/playground');
  const group = page.locator('.ui-expand').first();
  const toggle = group.getByRole('button', { name: 'Select options' });
  await toggle.click();
  await expect(group).toHaveCSS('clip-path', /^path\(/);
  await group.getByText('Notifications', { exact: true }).click();
  const actions = group.locator('.ui-selection-actions');
  await expect(actions).toBeVisible();
  // Wrapping the actions makes the same surface taller than its end caps.
  await actions.evaluate(el => el.style.maxWidth = '120px');
  await expect(actions).toHaveCSS('clip-path', /^path\(/);
  await actions.evaluate(el => el.style.removeProperty('max-width'));
  await expect(actions).toHaveCSS('clip-path', 'none');
  await toggle.click();
  await expect(group).toHaveCSS('clip-path', 'none');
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
  await page.evaluate(() => window.scrollTo({ top: 175, behavior: 'instant' }));
  await expect(bar).toHaveAttribute('data-appbar-phase', 'collapsed');
  await expect(bar.locator('.top-app-bar-title')).toHaveCSS('opacity', '1');
  const back = bar.locator('.top-app-bar-icon').first();
  await expect(back).toHaveCSS('box-shadow', 'none');
  await expect(back).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
  const card = await page.locator('.settings-column .panel').first().boundingBox();
  expect(Math.abs(card!.y - 124)).toBeLessThan(1);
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
  await expect(page.locator('.top-app-bar')).toHaveAttribute('data-layout-ready', 'true');
  const hero = page.locator('#main-content .top-app-bar-hero');
  await expect(hero).toHaveCSS('animation-name', 'fadeInUp');
  for (const [selector, slide] of [
    ['#main-content a[href="/settings/feature-flags"]', 'sesl-slide-from-end'],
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

for (const compact of [false, true]) test(`search slides between the tabs and the article edge without stretching the tabs (compact=${compact})`, async ({ page, context, baseURL }) => {
  await context.addCookies([
    { name: 'ff-compact-mobile-nav-enabled', value: String(compact), url: baseURL! },
    { name: 'ff-in-post-search-bar-enabled', value: 'true', url: baseURL! },
  ]);
  await page.setViewportSize({ width: 510, height: 640 });
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/blog');
  await expect(page.locator('#main-content .floating-search-anchor')).toHaveAttribute('data-fab-state', 'closed');
  const fab = page.locator('.mobile-search-fab');
  const tabs = page.locator('.mobile-nav-tabs');
  // Measure after scrolling to the card so Back restores the same row.
  await page.locator('.blog-index-card').first().evaluate(card => card.scrollIntoView({ block: 'center', behavior: 'instant' }));
  await expect(tabs).toHaveCSS('width', compact ? '224px' : '304px');
  await expect(fab).toHaveCSS('width', compact ? '52px' : '56px');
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
  await expect(result).toBeVisible();
  await page.locator('#blog-search-results a').filter({ hasText: 'Saved search result' }).click();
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
  const about = page.locator('a[href="/settings/about"]');
  await about.evaluate(el => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
  await about.click({ position: { x: 32, y: 24 } });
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
    // The URL can change while the loading shell is still mounted.
    await expect(page.locator('.playground-section').first()).toBeVisible();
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

test('dialog scrim covers the document behind Safari controls after scrolling', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 704 });
  await page.goto('/playground');
  const show = page.getByRole('button', { name: 'Show Dialog' });
  await show.evaluate(el => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
  await show.click();
  const dialog = page.locator('dialog:modal');
  await expect(dialog).toBeVisible();
  await expect.poll(() => dialog.evaluate(el => {
    const style = getComputedStyle(el, '::backdrop');
    const y = parseFloat(style.translate.split(' ')[1]);
    return style.position === 'absolute' && scrollY > innerHeight &&
      Math.abs(y - scrollY) < 1 && parseFloat(style.height) >= innerHeight * 3 - 1;
  })).toBe(true);
  await page.mouse.click(10, 100);
  await expect(dialog).toHaveCount(0);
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

test('opaque search keeps the selected option in the popup without moving the page', async ({ page, context, baseURL }) => {
  await context.addCookies([{ name: 'ff-in-post-search-bar-enabled', value: 'true', url: baseURL! }]);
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
  for (const surface of [panel, page.locator('#main-content .post-search-bar')]) {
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

for (const scheme of ['dark', 'light'] as const) {
  test(`mobile tabs and search keep the SESL glass colour in ${scheme} mode`, async ({ page }) => {
    await page.setViewportSize({ width: 470, height: 820 });
    await page.emulateMedia({ colorScheme: scheme });
    await page.goto('/blog');
    const backdrop = scheme === 'dark' ? '#151517' : '#f0f0f3';
    await page.addStyleTag({ content: `body::after {
      content: ""; position: fixed; inset: 0; z-index: 997; background: ${backdrop};
    }` });
    const tabs = page.locator('.mobile-nav-tabs');
    await expect(tabs).toHaveCSS('backdrop-filter', /blur\(/);
    const first = (await tabs.locator('.mobile-nav-tab').first().boundingBox())!;
    const search = (await page.locator('.mobile-search-fab').boundingBox())!;
    const screenshot = await page.screenshot({ scale: 'css' });
    const { data, info } = await sharp(screenshot).removeAlpha().raw().toBuffer({ resolveWithObject: true });
    // Sample between icons and inside the button, clear of its rim and glyph.
    const expected = scheme === 'dark' ? [38, 38, 40] : [251, 251, 253];
    for (const x of [first.x + first.width, search.x + 10]) {
      const offset = (Math.round(search.y + search.height / 2) * info.width + Math.round(x)) * info.channels;
      expected.forEach((value, i) => expect(Math.abs(data[offset + i] - value)).toBeLessThanOrEqual(3));
    }
  });
}

test('glass is opt-in and respects site and system overrides', async ({ page, browserName }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/blog');
  const surfaces = page.locator('.mobile-nav-tabs, .mobile-search-fab, .floating-search-bar');
  await expect(surfaces).toHaveCount(3);
  const filters = () => surfaces.evaluateAll(nodes => nodes.map(el => getComputedStyle(el).backdropFilter));
  await expect.poll(filters).toEqual(Array(3).fill(expect.stringContaining('blur(')));
  await expect(page.locator('.floating-search-bar')).not.toHaveAttribute('data-slot', 'smooth-corners');
  // WebKit splits the colour between a translucent fill and the filter.
  const fills = () => surfaces.evaluateAll(nodes => nodes.map(el => getComputedStyle(el).backgroundColor));
  const transparent = 'rgba(0, 0, 0, 0)';
  if (browserName === 'webkit') {
    const [tabs, button, field] = await fills();
    expect(tabs).toMatch(/^rgba\(.+, 0\.[56]\d*\)$/);
    expect([button, field]).toEqual([tabs, tabs]);
  } else {
    await expect.poll(fills).toEqual(Array(3).fill(transparent));
  }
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

test('Blog layout and Settings share one toolbar surface with and without blur', async ({ page, browserName }) => {
  // Short windows start collapsed regardless of article count or scroll restoration.
  await page.setViewportSize({ width: 600, height: 390 });
  await page.goto('/blog');
  const group = page.locator('.top-app-bar-action-group');
  const buttons = group.locator('.top-app-bar-icon');
  await expect(buttons).toHaveCount(2);
  await expect(page.locator('.top-app-bar')).toHaveAttribute('data-appbar-phase', 'collapsed');

  for (const blur of [true, false]) {
    await page.evaluate(enabled => { document.documentElement.dataset.progressiveBlur = String(enabled); }, blur);
    await expect(group).not.toHaveCSS('box-shadow', 'none');
    await expect(group).toHaveCSS('backdrop-filter', blur ? /blur\(/ : 'none');
    if (blur && browserName === 'webkit') {
      const tint = await page.locator('.mobile-nav-tabs').evaluate(el => getComputedStyle(el).backgroundColor);
      await expect(group).toHaveCSS('background-color', tint);
    }
    if (!blur) await expect(group).toHaveCSS('background-color', /^rgb\(/);
    for (const button of await buttons.all()) {
      await expect(button).toHaveCSS('box-shadow', 'none');
      await expect(button).toHaveCSS('backdrop-filter', 'none');
      await expect(button).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
    }
  }
});

test('Blog content menu is inset, elevated outside its clip and clear of its row', async ({ page, context, baseURL }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await context.addCookies([{ name: 'ff-blog-content-edition', value: 'college', url: baseURL! }]);
  await page.setViewportSize({ width: 390, height: 800 });
  await page.goto('/settings/feature-flags');
  const row = page.getByRole('button', { name: /^Blog content/ });
  await row.evaluate(el => el.scrollIntoView({ block: 'end', behavior: 'instant' }));
  await row.press('ArrowDown');
  const menu = page.getByRole('menu', { name: 'Blog content' });
  const frame = page.locator('.ui-menu-frame');
  await expect(menu).toHaveCSS('clip-path', /^path\(/);
  await expect(frame).toHaveCSS('clip-path', 'none');
  await frame.evaluate(el => Promise.all(el.getAnimations().map(animation => animation.finished)));
  expect(await frame.evaluate(el => el.getAnimations().length)).toBe(0);
  await expect(frame).not.toHaveCSS('box-shadow', 'none');
  const selected = menu.getByRole('menuitemradio', { name: 'College' });
  await expect(selected).toBeChecked();
  await expect(selected.locator('.ui-menu-item-label')).toHaveCSS('font-weight', '600');
  await expect.poll(async () => {
    const box = (await menu.boundingBox())!;
    return (await row.boundingBox())!.y - box.y - box.height;
  }).toBeCloseTo(16, 0);
  const title = row.locator('.ui-row-title');
  expect((await menu.boundingBox())!.x).toBeCloseTo((await title.boundingBox())!.x, 0);
  const insets = await menu.evaluate(el => {
    const bounds = el.getBoundingClientRect();
    const items = el.querySelectorAll('.ui-menu-item');
    const first = items[0].getBoundingClientRect();
    const last = items[items.length - 1].getBoundingClientRect();
    return [first.top - bounds.top, bounds.right - first.right, bounds.bottom - last.bottom, last.left - bounds.left];
  });
  expect(insets).toEqual([6, 6, 6, 6]);
  const back = page.getByRole('link', { name: 'Back', exact: true });
  for (const blur of [true, false]) {
    await page.evaluate(enabled => { document.documentElement.dataset.progressiveBlur = String(enabled); }, blur);
    await expect(menu).toHaveCSS('backdrop-filter', blur ? /blur\(/ : 'none');
    // The toolbar transitions its background when blur is toggled.
    for (const property of ['backdrop-filter', 'background-color']) {
      await expect(back).toHaveCSS(property, await menu.evaluate((el, key) => getComputedStyle(el).getPropertyValue(key), property));
    }
  }
  await page.keyboard.press('Escape');
  await expect(frame).toHaveCount(0);
  await expect(row).toBeFocused();
});

test('dropdowns leave a gap above and below triggers and scroll in short windows', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 600 });
  await page.goto('/settings');
  await expect(page.getByText('Show search bar')).toBeVisible();
  await expect(page.getByText('Reading layout')).toHaveCount(0);
  await page.goto('/settings/feature-flags');
  const choice = page.getByRole('button', { name: /^Blog content/ });
  await choice.evaluate(el => el.scrollIntoView({ block: 'end', behavior: 'instant' }));
  await choice.press('ArrowDown');
  const menu = page.getByRole('menu');
  await expect(menu).toBeVisible();
  await expect.poll(async () => {
    const box = (await menu.boundingBox())!;
    return (await choice.boundingBox())!.y - box.y - box.height;
  }).toBeCloseTo(16, 0);

  await page.setViewportSize({ width: 600, height: 210 });
  await page.goto('/blog/oneui-design-kit');
  await page.getByRole('button', { name: 'More post options' }).click();
  await expect(menu).toBeVisible();
  const group = page.getByRole('group', { name: 'Post actions' });
  await expect.poll(async () => {
    const box = (await group.boundingBox())!;
    return (await menu.boundingBox())!.y - box.y - box.height;
  }).toBeCloseTo(10, 0);
  expect(await menu.evaluate(el => el.scrollHeight > el.clientHeight)).toBe(true);
  await page.keyboard.press('End');
  await expect(menu.getByRole('menuitem').last()).toBeInViewport();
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
  await expect.poll(async () => {
    const group = (await page.locator('.top-app-bar-action-group').boundingBox())!;
    return (await menu.boundingBox())!.y - group.y - group.height;
  }).toBeCloseTo(10, 0);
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
  const categories = page.getByRole('group', { name: 'Categories' });
  const sorting = page.getByRole('group', { name: 'Sort by' });
  const category = categories.getByRole('button').first();
  const oldest = sorting.getByRole('button', { name: 'Oldest first' });
  await expect(search).toBeEnabled();
  await expect(sorting).toHaveCount(0);
  await search.click();
  await expect(sorting.getByRole('button', { name: 'Newest first' })).toHaveAttribute('aria-pressed', 'true');
  expect((await sorting.boundingBox())!.y).toBeGreaterThan((await categories.boundingBox())!.y);
  await category.click();
  await expect(category).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('.blog-index-card').first()).toContainText('First result');
  const slug = queries[0].get('category');
  expect(slug).toBeTruthy();
  await oldest.click();
  await expect(oldest).toHaveAttribute('aria-pressed', 'true');
  await expect(sorting.locator('[aria-pressed=true]')).toHaveCount(1);
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect.poll(() => queries[1]?.get('sort')).toBe('oldest');
  await expect(page.locator('#blog-search-results')).toHaveCount(0);
  await expect(page.locator('.blog-search-filters button')).toHaveCount(2);
  await page.keyboard.press('Escape');
  await layout.click();
  await page.getByRole('menuitemradio', { name: 'List' }).click();
  await page.getByRole('button', { name: 'Load more articles' }).click();
  const rows = page.locator('.blog-list-row');
  await expect(rows).toHaveCount(2);
  await expect(rows.first().locator('.blog-list-excerpt')).toHaveText('Article summary');
  expect(queries.map(q => [q.get('page'), q.get('sort'), q.get('category')])).toEqual([
    ['1', null, slug], ['1', 'oldest', slug], ['2', 'oldest', slug],
  ]);
  await rows.first().click();
  await page.getByRole('link', { name: 'Back', exact: true }).press('Enter');
  await expect(rows).toHaveCount(2);
  await search.click();
  await expect(oldest).toHaveAttribute('aria-pressed', 'true');
  await expect(category).toHaveAttribute('aria-pressed', 'true');
  expect(queries).toHaveLength(3);
  await category.click();
  await expect(rows).toHaveCount(1);
  expect(queries[3].get('sort')).toBe('oldest');
  expect(queries[3].has('category')).toBe(false);
  await page.getByRole('textbox', { name: 'Search blog' }).blur();
  await expect(oldest).toBeVisible();
});

test('blog filters keep the feed and search controls anchored during result swaps', async ({ page, context, baseURL }) => {
  await context.addCookies([{ name: 'ff-blog-content-edition', value: 'college', url: baseURL! }]);
  await page.setViewportSize({ width: 1100, height: 840 });
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.addInitScript(() => localStorage.setItem('recent-searches:blog', '["design"]'));
  let release!: () => void;
  const pending = new Promise<void>(resolve => { release = resolve; });
  await page.route('**/api/blog/posts?*', async route => {
    await pending;
    const id = new URL(route.request().url()).searchParams.get('category') || 'sorted';
    await route.fulfill({ json: { posts: [{
      id, slug: id, title: { rendered: 'Filtered article' }, date: '2026-01-01',
      excerpt: { rendered: 'Summary' }, categories: [], tags: [], featuredImageUrl: null,
    }], hasMore: false } });
  });
  await page.goto('/blog');
  const feed = page.locator('.blog-posts-slide-wrapper');
  const category = page.getByRole('group', { name: 'Categories' }).getByRole('button').first();
  const input = page.getByRole('textbox', { name: 'Search blog' });
  await input.click();
  await expect(page.locator('.search-recent')).toBeVisible();
  await page.evaluate(() => Promise.all(document.getAnimations().filter(a =>
    a.effect?.getComputedTiming().iterations !== Infinity).map(a => a.finished.catch(() => {}))));
  const positions = () => page.evaluate(() =>
    ['.blog-post-grid', '.floating-search-bar', '.search-panel-chips'].map(selector =>
      Math.round(document.querySelector(selector)!.getBoundingClientRect().top)));
  const initial = await positions();
  try {
    await category.click();
    await expect(feed).toHaveAttribute('aria-busy', 'true');
    expect(await positions()).toEqual(initial);
  } finally {
    release();
  }
  await expect(feed).toContainText('Filtered article');
  await expect(feed).toContainText('1 article');
  expect(await positions()).toEqual(initial);
  await category.click();
  await expect(feed).not.toContainText('Filtered article');
  expect(await positions()).toEqual(initial);
  await page.getByRole('button', { name: 'Oldest first' }).click();
  await expect(feed).toContainText('Filtered article');
  expect(await positions()).toEqual(initial);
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
  await expect(page.getByRole('group', { name: 'Sort by' })).toBeVisible();
});

test('Desktop blog search sorts inline and keeps typed text', async ({ page }) => {
  await page.setViewportSize({ width: 1100, height: 840 });
  await page.goto('/blog');
  const input = page.getByRole('textbox', { name: 'Search blog' });
  await expect(page.locator('.floating-search-bar [aria-haspopup="dialog"]')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Filter and sort' })).toHaveCount(0);
  await input.fill('design');
  const title = page.getByRole('button', { name: 'Title (A–Z)', exact: true });
  const preview = page.locator('#blog-search-results');
  await expect(preview).toBeVisible();
  const sorted = page.waitForRequest(request => {
    const url = new URL(request.url());
    return url.pathname === '/api/blog/posts' && url.searchParams.get('sort') === 'title';
  });
  await title.click();
  expect(new URL((await sorted).url()).searchParams.get('q')).toBe('design');
  await expect(input).toHaveValue('design');
  await expect(input).toBeFocused();
  await expect(title).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByRole('group', { name: 'Categories' })).toBeVisible();
  await expect(preview).toHaveCount(0);
  await expect(input).not.toHaveAttribute('aria-controls');
  await input.press('Escape');
  const remove = page.getByRole('button', { name: 'Remove sort Title (A–Z)' });
  await expect(remove).toBeVisible();
  await remove.click();
  await expect(page.locator('.search-panel')).toHaveCount(0);
  await expect(input).toHaveValue('design');
  await input.focus();
  await expect(preview).toBeVisible();
  await expect(page.locator('.blog-search-filters')).toHaveCount(0);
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
  await page.evaluate(() => window.scrollTo({ top: 175, behavior: 'instant' }));
  await expect(bar).toHaveAttribute('data-appbar-phase', 'collapsed');
  const rest = await page.evaluate(() => scrollY);
  await page.evaluate(() => window.scrollBy({ top: 4, behavior: 'instant' }));
  await expect(bar).toHaveAttribute('data-appbar-phase', 'floating');
  await expect(bar.locator('.top-app-bar-title')).toHaveCSS('opacity', '0');
  const back = bar.locator('a[aria-label="Back"]');
  await expect(back).not.toHaveCSS('box-shadow', 'none');
  await page.evaluate(top => window.scrollTo({ top, behavior: 'instant' }), rest);
  await expect(bar).toHaveAttribute('data-appbar-phase', 'collapsed');
  await expect(bar.locator('.top-app-bar-title')).toHaveCSS('opacity', '1');
  await expect(back).toHaveCSS('box-shadow', 'none');
});

test('mobile search keeps active article results through keyboard dismissal only', async ({ page, context, baseURL }) => {
  await context.addCookies([{ name: 'ff-in-post-search-bar-enabled', value: 'true', url: baseURL! }]);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/blog/oneui-design-kit');
  const fab = page.locator('.mobile-search-fab');
  const input = page.getByRole('combobox', { name: 'Search in post' });
  const panel = page.locator('.search-panel');
  const keyboard = (shown: boolean) => page.evaluate(shown => {
    const viewport = window.visualViewport!;
    Object.defineProperty(viewport, 'height', { configurable: true, value: innerHeight - (shown ? 300 : 0) });
    viewport.dispatchEvent(new Event('resize'));
  }, shown);
  await fab.click();
  await expect(input).toBeFocused();
  await keyboard(true);
  await panel.getByRole('button', { name: 'Text', exact: true }).click();
  await expect(input).toHaveValue('');
  await keyboard(false);
  await input.blur();
  await expect(panel.getByRole('button', { name: 'Text', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await expect(input).not.toBeFocused();
  await panel.getByRole('option').first().click();
  await expect(panel).toHaveCount(0);
  await expect(fab).toHaveAttribute('data-state', 'shown');

  await fab.click();
  await expect(input).toBeFocused();
  await keyboard(true);
  await input.fill('design');
  await expect(panel.getByRole('option').first()).toBeVisible();
  await input.blur();
  await keyboard(false);
  await expect(panel.getByRole('option').first()).toBeVisible();
  await page.mouse.click(12, 120);
  await expect(panel).toHaveCount(0);
  await expect(fab).toHaveAttribute('data-state', 'shown');

  await fab.click();
  await expect(input).toHaveValue('design');
  await keyboard(true);
  await input.fill('');
  await keyboard(false);
  await expect(fab).toHaveAttribute('data-state', 'shown');
  await expect(panel).toHaveCount(0);
});

test('blog search reopens with the chosen category in view and independent sorting', async ({ page, context, baseURL }) => {
  await context.addCookies([{ name: 'ff-blog-content-edition', value: 'college', url: baseURL! }]);
  await page.setViewportSize({ width: 320, height: 760 });
  await page.goto('/blog');
  const fab = page.locator('.mobile-search-fab');
  await fab.click();
  const categories = page.getByRole('group', { name: 'Categories' });
  const last = categories.getByRole('button').last();
  await last.click();
  await page.getByRole('button', { name: 'Title (A–Z)' }).click();
  await page.keyboard.press('Escape');
  await fab.click();
  await expect(last).toHaveAttribute('aria-pressed', 'true');
  await expect(last).toBeInViewport({ ratio: 0.95 });
  await expect(page.getByRole('button', { name: 'Title (A–Z)', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByRole('button', { name: 'Newest first' })).toBeInViewport({ ratio: 0.95 });
  const bar = page.locator('.floating-search-bar');
  const input = bar.getByRole('textbox');
  await input.fill('design');
  await expect(bar.locator('.blog-search-filters button')).toHaveCount(2);
  expect(await bar.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
  expect((await input.boundingBox())!.width).toBeGreaterThan(50);
  await bar.getByRole('button', { name: /Remove category/ }).click();
  await expect(last).toHaveAttribute('aria-pressed', 'false');
  await expect(page.locator('#blog-search-results')).toHaveCount(0);
  await bar.getByRole('button', { name: /Remove sort/ }).click();
  await expect(input).toHaveValue('design');
  await expect(page.locator('#blog-search-results')).toBeVisible();
});

test('mobile search keeps the category chip without duplicate results until an outside tap', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/blog');
  const fab = page.locator('.mobile-search-fab');
  await fab.click();
  const input = page.getByRole('textbox', { name: 'Search blog' });
  await expect(input).toBeFocused();
  const category = page.locator('.search-panel-chips button[aria-pressed]').first();
  await category.click();
  await expect(category).toHaveAttribute('aria-pressed', 'true');
  await input.blur();
  await expect(page.locator('.blog-search-filters button')).toHaveText(await category.innerText());
  await expect(page.locator('#blog-search-results')).toHaveCount(0);
  await expect(category).toBeVisible();
  await page.mouse.click(12, 120);
  await expect(fab).toHaveAttribute('data-state', 'shown');
  await expect(page.locator('.search-panel')).toHaveCount(0);
});

test('keyboard search reveals the mobile field, preserves the query and hands back to the FAB', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/blog');
  const plate = page.locator('#main-content .floating-search-anchor');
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

test('Playground selection only reveals controls when the mouse can use them', async ({ page }) => {
  await page.setViewportSize({ width: 862, height: 1038 });
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/playground');
  const toggle = page.getByRole('button', { name: 'Select options' });
  const body = page.locator('.ui-expand > div');
  await expect(toggle).toHaveAttribute('aria-expanded', 'false');
  await expect(body).toHaveCSS('height', '0px');
  await toggle.click();
  const search = body.getByRole('searchbox');
  await search.click();
  await expect(search).toBeFocused();
  await body.getByText('Notifications', { exact: true }).click();
  await expect(body.getByRole('status')).toHaveText('1 selected');
  await body.getByRole('tab', { name: /Selected/ }).click();
  await expect(body.getByRole('checkbox', { name: 'Notifications' })).toBeChecked();
  await toggle.click();
  await expect(body).toHaveCSS('height', '0px');
  await toggle.click();
  await body.getByRole('checkbox', { name: 'Select all' }).click();
  await expect(body.getByRole('status')).toHaveText('3 selected');
});

test('selection in Playground can be filtered, changed with tabs and undone', async ({ page }) => {
  await page.goto('/playground');
  await page.getByRole('button', { name: 'Select options' }).click();
  const selection = page.locator('.ui-selection');
  await selection.getByRole('searchbox').fill('no results');
  await selection.getByRole('button', { name: 'Clear Search' }).click();
  await expect(selection.getByRole('searchbox')).toBeFocused();
  await expect(selection.getByRole('searchbox')).toHaveValue('');
  await selection.getByRole('searchbox').fill('notif');
  await selection.getByRole('checkbox', { name: 'Select all' }).click();
  await selection.getByRole('tab', { name: 'All' }).press('ArrowRight');
  await expect(selection.locator('.ui-group').getByRole('checkbox')).toHaveCount(1);
  await selection.getByRole('button', { name: 'Remove selected' }).click();
  await expect(selection.locator('.ui-group').getByRole('checkbox')).toHaveCount(2);
  await expect(page.getByRole('progressbar', { name: 'Options remaining' })).toHaveAttribute('aria-valuenow', '2');
  await expect(page.getByText('2 of 3', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Undo' }).click();
  await expect(selection.locator('.ui-group').getByRole('checkbox')).toHaveCount(3);
  await expect(page.getByText('3 of 3', { exact: true })).toBeVisible();
});

test('long results scroll without an overlay scrollbar and animate layout changes only inside the list', async ({ page, browserName }) => {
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
  await page.evaluate(() => window.scrollTo({ top: 580, behavior: 'instant' }));
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(100);
  await expect(page.getByRole('slider', { name: 'Scroll articles' })).toHaveCount(0);
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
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
  await expect(selection.locator('.ui-group').getByRole('checkbox').first()).toBeVisible();
  const before = (await context.cookies()).filter(cookie => cookie.name.startsWith('ff-'));
  await selection.locator('.ui-group').getByRole('checkbox').first().check();
  await selection.getByRole('button', { name: 'Reset selected' }).click();
  const remaining = (await context.cookies()).filter(cookie => cookie.name.startsWith('ff-'));
  expect(remaining).toHaveLength(before.length - 1);
  await page.getByRole('button', { name: 'Undo' }).click();
  await expect.poll(async () => (await context.cookies()).filter(cookie => cookie.name.startsWith('ff-')).length).toBe(before.length);
});

test('selection keeps filtered checks and exits on Escape without navigation', async ({ page }) => {
  await page.goto('/playground');
  await page.getByRole('button', { name: 'Select options' }).click();
  const panel = page.locator('.ui-selection');
  const all = panel.getByRole('checkbox', { name: 'Select all' });
  await panel.locator('.ui-group input').first().check();
  await expect(all).toBeChecked({ indeterminate: true });
  await expect(page.locator('.ui-go-to-top')).toBeHidden();
  await expect(panel.getByRole('status')).toHaveText('1 selected');
  await all.click();
  await expect(panel.getByRole('status')).toHaveText('3 selected');
  await page.keyboard.press('Escape');
  await expect(panel.getByRole('status')).toHaveText('0 selected');
  await expect(all).toBeFocused();
  await expect(page).toHaveURL(/playground$/);
});

test('sheet returns from a short drag and dismisses from the release point', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 740 });
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/settings');
  await page.getByRole('button', { name: /^Blur effects/ }).click();
  const sheet = page.getByRole('dialog');
  const handle = sheet.locator('.ui-sheet-handle');
  await handle.evaluate(el => Promise.all(el.parentElement!.getAnimations().map(a => a.finished)));
  const { x, y } = (await handle.boundingBox())!;
  const drag = async (distance: number) => {
    await page.mouse.move(x + 100, y + 10);
    await page.mouse.down();
    await page.mouse.move(x + 100, y + 10 + distance, { steps: 3 });
    await page.mouse.up();
  };
  await drag(9);
  await expect.poll(async () => Math.abs((await handle.boundingBox())!.y - y)).toBeLessThan(1);
  await drag(140);
  await expect(sheet).toHaveCount(0);
});

test('keyboard presses release and a drag cancels feedback before pointerup', async ({ page }) => {
  await page.goto('/playground');
  const show = page.getByRole('button', { name: 'Show Dialog' });
  // The 36px button can be a native capsule, which skips the smoothing path.
  await expect(page.locator('html')).toHaveAttribute('data-corner-smoothing', 'true');
  await show.focus();
  await page.keyboard.down('Space');
  await expect(show).toHaveClass(/is-pressed/);
  await page.keyboard.up('Space');
  await page.getByRole('button', { name: 'Cancel', exact: true }).click();
  await show.dispatchEvent('pointerdown', { isPrimary: true, button: 0, pointerId: 4 });
  await show.dispatchEvent('pointermove', { isPrimary: true, pointerId: 4, clientX: 32 });
  await expect(show).not.toHaveClass(/is-pressed/);
});

test('artwork follows blur strength, adaptive quality and the off switch', async ({ page, context, baseURL }) => {
  await context.addCookies([{ name: 'ff-projects-enabled', value: 'true', url: baseURL! }]);
  await page.addInitScript(() => localStorage.setItem('blurStrength', '75'));
  await page.goto('/');
  const art = page.locator('.project-app-card-progressive-blur').first();
  const action = page.locator('.project-app-card-action').first();
  await expect(art).toHaveCSS('backdrop-filter', 'blur(2.25px)');
  await expect(action).toHaveCSS('backdrop-filter', 'blur(9px)');
  await page.evaluate(() => { document.documentElement.dataset.blurQuality = 'light'; });
  await expect(art).toHaveCSS('backdrop-filter', 'blur(6px)');
  for (const layer of ['::before', '::after']) {
    expect(await art.evaluate((node, pseudo) => getComputedStyle(node, pseudo).content, layer)).toBe('none');
  }
  await page.evaluate(() => { delete document.documentElement.dataset.blurQuality; });
  await expect(art).toHaveCSS('backdrop-filter', 'blur(2.25px)');
  await page.evaluate(() => { document.documentElement.dataset.progressiveBlur = 'false'; });
  await expect(art).toBeHidden();
  await expect(action).toHaveCSS('backdrop-filter', 'none');
});

test('large text and rotation keep sheet body and actions reachable', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await page.goto('/settings');
  await page.addStyleTag({ content: 'html { font-size: 200% !important; }' });
  await page.getByRole('button', { name: /^Blur effects/ }).click();
  const dialog = page.getByRole('dialog');
  for (const [width, height] of [[320, 700], [630, 360], [844, 390], [390, 740]]) {
    await page.setViewportSize({ width, height });
    await expect.poll(() => dialog.evaluate(el => {
      const rect = el.getBoundingClientRect();
      const body = el.querySelector('.ui-dialog-body')!;
      const actions = el.querySelector('.ui-dialog-actions')!.getBoundingClientRect();
      return rect.top >= 0 && actions.bottom <= innerHeight && body.clientHeight > 40 &&
        body.scrollWidth <= body.clientWidth && el.scrollWidth <= el.clientWidth;
    })).toBe(true);
  }
  await dialog.getByRole('button', { name: 'Cancel' }).click();
});

test('Back to top stops at the compact Feature flags title and permits further expansion', async ({ page, browserName }) => {
  await page.setViewportSize({ width: 539, height: 1038 });
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/settings/feature-flags');
  const bar = page.locator('.top-app-bar');
  const top = page.locator('.ui-go-to-top');
  await expect(bar).toHaveAttribute('data-appbar-phase', 'expanded');
  await page.evaluate(() => window.scrollTo({ top: 1100, behavior: 'instant' }));
  await expect(bar).toHaveAttribute('data-appbar-phase', 'floating');
  await top.click();
  await expect(bar).toHaveAttribute('data-appbar-phase', 'collapsed');
  await expect(bar.locator('.top-app-bar-title')).toHaveCSS('opacity', '1');
  await expect(top).toHaveAttribute('aria-hidden', 'true');
  await expect.poll(() => page.locator('.top-app-bar-hero').evaluate(el =>
    Math.round(el.getBoundingClientRect().bottom))).toBe(80);
  if (browserName === 'chromium') {
    const client = await page.context().newCDPSession(page);
    const finger = (y: number) => [{ x: 255, y }];
    await client.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: finger(320) });
    for (let y = 335; y <= 500; y += 15) {
      await client.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: finger(y) });
    }
    await client.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  } else {
    // Mobile WebKit has no Playwright wheel or swipe input.
    await page.evaluate(() => window.scrollBy({ top: -180, behavior: 'instant' }));
  }
  await expect(bar).toHaveAttribute('data-appbar-phase', 'expanded');
  await expect(page.locator('.top-app-bar-hero-title')).toHaveCSS('opacity', '1');
});

test('Back to top follows the content and ignores inline search', async ({ page }) => {
  await page.goto('/playground');
  const button = page.locator('.ui-go-to-top');
  for (const width of [390, 862, 1440, 1850]) {
    await page.setViewportSize({ width, height: 820 });
    await page.evaluate(() => window.scrollTo({ top: 1100, behavior: 'instant' }));
    await expect(button).toHaveCSS('bottom', '24px');
    await expect.poll(() => button.evaluate(node => {
      const content = document.querySelector('.main-content')!.getBoundingClientRect();
      const rect = node.getBoundingClientRect();
      return Math.abs(rect.left + rect.width / 2 - content.left - content.width / 2);
    })).toBeLessThan(1);
  }
});

test('Samsung Internet keeps its native Back to top', async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(navigator, 'userAgent', { value: 'Mozilla/5.0 (Linux; Android 16) SamsungBrowser/29.0 Chrome/136 Mobile Safari/537.36' }));
  await page.goto('/playground');
  await expect(page.getByRole('button', { name: 'Show Dialog' })).toBeVisible();
  await page.evaluate(() => window.scrollTo({ top: 1100, behavior: 'instant' }));
  await expect(page.locator('.ui-go-to-top')).toHaveCount(0);
});

test('a stationary press selects an override, while a swipe leaves it alone', async ({ page }) => {
  await page.goto('/settings/feature-flags');
  const text = page.locator('[data-select-key]').first();
  await text.scrollIntoViewIfNeeded();
  const event = { pointerType: 'touch', isPrimary: true, pointerId: 8, button: 0 };
  await text.dispatchEvent('pointerdown', event);
  await text.dispatchEvent('pointermove', { ...event, clientY: 50 });
  await page.waitForTimeout(525);
  await expect(page.locator('.ui-context-bar')).toHaveCount(0);
  await text.dispatchEvent('pointerdown', event);
  const bar = page.locator('.ui-context-bar');
  await expect(bar.getByRole('status')).toHaveText('1 selected');
  await expect(bar.getByRole('checkbox')).toBeChecked({ indeterminate: true });
  await expect(page.locator('.feature-flags input:checked')).toHaveCount(1);
  await expect(page.locator('.feature-flags .ui-switch')).toHaveCount(0);
  await page.keyboard.press('Escape');
  await expect(page.getByRole('button', { name: 'Select overrides' })).toBeFocused();
  await expect(page.locator('.ui-context-bar')).toHaveCount(0);
});

test('Select stays visible without local overrides and works after the first change', async ({ page, context }) => {
  await page.goto('/settings/feature-flags');
  // Keep the SESL layout loaded while removing the test fixture's local overrides.
  const reset = page.getByRole('button', { name: /^Reset all overrides/ });
  await expect(reset).toBeVisible();
  await context.clearCookies({ name: /^ff-/ });
  await page.evaluate(() => window.dispatchEvent(new Event('flag-overrides-changed')));
  await expect(reset).toHaveCount(0);
  const select = page.getByRole('button', { name: 'Select overrides' });
  await expect(select).toBeInViewport({ ratio: 1 });
  await select.click();
  await expect(page.getByText('Change a flag first to select overrides.')).toBeVisible();
  await expect(page.locator('.ui-context-bar')).toHaveCount(0);
  await page.locator('label[for="flag-toggle-misc-section-enabled"]').click();
  await expect(reset).toBeVisible();
  await select.click();
  const bar = page.locator('.ui-context-bar');
  await bar.getByRole('checkbox', { name: 'Select all' }).check();
  await expect(bar.getByRole('status')).toHaveText('1 selected');
  await page.getByRole('button', { name: 'Reset selected' }).click();
  await expect(select).toBeInViewport({ ratio: 1 });
  await expect(reset).toHaveCount(0);
});

test('flag selection uses separate app bar actions and a persistent count', async ({ page }) => {
  await page.goto('/settings/feature-flags');
  const bar = page.getByRole('navigation', { name: 'Page controls' });
  const select = bar.getByRole('button', { name: 'Select overrides' });
  await expect(select).toHaveText('Select');
  const actionFont = await select.evaluate(el => getComputedStyle(el).font);
  await expect(select).toHaveCSS('box-shadow', 'none');
  await page.evaluate(() => window.scrollTo({ top: 550, behavior: 'instant' }));
  await expect(bar).toHaveAttribute('data-appbar-phase', 'floating');
  const back = bar.getByRole('link', { name: 'Back' });
  const shadow = await back.evaluate(async el => {
    await Promise.allSettled(el.getAnimations().map(animation => animation.finished));
    return getComputedStyle(el).boxShadow;
  });
  expect(shadow).not.toBe('none');
  await expect(select).toHaveCSS('box-shadow', shadow);
  await select.click();
  const all = bar.locator('label');
  const count = bar.getByRole('status');
  const cancel = bar.getByRole('button', { name: 'Cancel' });
  await expect(bar.locator('.top-app-bar-container')).toHaveCSS('box-shadow', 'none');
  await expect(cancel).toHaveCSS('font', actionFont);
  for (const control of [all, cancel]) {
    await expect(control).toHaveCSS('box-shadow', shadow);
    expect((await control.boundingBox())!.height).toBe(48);
  }
  await expect(count).toHaveText('0 selected');
  await expect(count).toHaveCSS('opacity', '1');
  await expect(count).toHaveCSS('box-shadow', 'none');
  await expect(count).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
  await expect(count).toHaveCSS('backdrop-filter', 'none');
  await expect(count).toHaveCSS('font-weight', '700');
  await all.click();
  await expect(count).toHaveText('3 selected');
  await page.setViewportSize({ width: 320, height: 640 });
  await expect(cancel).toBeInViewport({ ratio: 1 });
  await expect.poll(() => count.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
  const [left, middle, right] = await Promise.all([all, count, cancel].map(control => control.boundingBox()));
  expect(left!.x + left!.width).toBeLessThan(middle!.x);
  expect(middle!.x + middle!.width).toBeLessThan(right!.x);
  expect(middle!.height).toBeLessThanOrEqual(48);
  await cancel.click();
  await expect(select).toBeFocused();
});

test('flag search uses the post field and hands back to the edge FAB on phones', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/settings/feature-flags');
  const width = page.viewportSize()!.width;
  const mobile = width < 700;
  const fab = page.locator('.mobile-search-fab');
  const bar = page.locator('#main-content .post-search-bar');
  const search = page.getByRole('searchbox', { name: 'Search flags' });
  await expect(page.locator('.ui-flag-filters .ui-edit, .mobile-nav-tabs')).toHaveCount(0);
  if (mobile) {
    await expect(fab).toBeEnabled();
    const box = (await fab.boundingBox())!;
    expect(width - box.x - box.width).toBeCloseTo(16, 0);
    await fab.click();
  } else {
    await expect(bar).toHaveCSS('width', '440px');
    await search.click();
  }
  await expect(search).toBeFocused();
  if (mobile) await expect(bar).toHaveCSS('width', `${width - 32}px`);
  else {
    await expect.poll(async () => Math.round((await bar.boundingBox())!.width)).toBeGreaterThan(width - 200);
    await expect.poll(async () => {
      const rect = (await bar.boundingBox())!;
      return rect.x + rect.width;
    }).toBeCloseTo(width - 20, 0);
  }
  await expect(bar).not.toHaveAttribute('data-slot', 'smooth-corners');
  expect(await bar.evaluate(el => el.style.clipPath)).toBe('');
  await expect(bar).toHaveCSS('backdrop-filter', /blur\(/);
  await search.fill('  PREVIEW normal or college  ');
  await expect(page.locator('#main-content .feature-flags .ui-row-title')).toHaveText(['Blog content']);
  await search.fill('no such flag');
  await expect(page.getByText('No matching flags')).toBeVisible();
  await page.keyboard.press('Escape');
  if (mobile) await expect(fab).toHaveAttribute('data-state', 'shown');
  await page.keyboard.press('Control+k');
  await expect(search).toBeFocused();
  await expect(search).toHaveValue('no such flag');
  await page.getByRole('button', { name: 'Clear search' }).click();
  await expect(search).toHaveValue('');
  await expect(search).toBeFocused();
  await expect(page.locator('.feature-flags .ui-row').first()).toBeVisible();
});

test('filters and select all change only the visible overrides', async ({ page }) => {
  await page.goto('/settings/feature-flags');
  await page.getByRole('button', { name: 'Overridden', exact: true }).click();
  await expect(page.locator('.feature-flags .ui-row')).toHaveCount(3);
  const name = await page.locator('#main-content .feature-flags .ui-row-title').first().innerText();
  await page.getByRole('button', { name: 'Select overrides' }).click();
  const search = page.getByRole('searchbox', { name: 'Search flags' });
  await page.keyboard.press('Control+k');
  await expect(search).toBeFocused();
  await search.fill(name);
  await page.keyboard.press('Escape');
  await page.getByRole('checkbox', { name: 'Select all', exact: true }).check();
  await page.keyboard.press('Control+k');
  await expect(search).toBeFocused();
  await page.getByRole('button', { name: 'Clear search' }).click();
  const actions = (await page.locator('.ui-selection-actions').boundingBox())!;
  expect(actions.y + actions.height).toBeLessThan((await page.locator('#main-content .post-search-bar').boundingBox())!.y);
  await page.keyboard.press('Escape');
  await expect(page.locator('.ui-context-bar [role=status]')).toHaveText('1 selected');
  await page.getByRole('button', { name: 'Reset selected' }).click();
  await expect(page.locator('.feature-flags .ui-row')).toHaveCount(2);
  await page.getByRole('button', { name: 'Undo' }).click();
  await expect(page.locator('.feature-flags .ui-row')).toHaveCount(3);
});

for (const colorScheme of ['light', 'dark'] as const) {
  test(`SESL slider has a ring at rest and a straight fill edge while held in ${colorScheme} mode`, async ({ page }) => {
    await page.emulateMedia({ colorScheme, reducedMotion: 'no-preference' });
    await page.goto('/settings');
    await page.getByRole('button', { name: /^Blur effects/ }).click();
    const control = page.locator('.ui-seek-control');
    const track = control.locator('.ui-seek-track');
    const slider = control.getByRole('slider');
    await expect(slider).toBeVisible();
    // The sheet slides up after its controls become visible.
    await page.getByRole('dialog').evaluate(el => Promise.all(el.getAnimations().map(a => a.finished)));
    const { x, y, width, height } = (await track.boundingBox())!;
    await page.mouse.move(x + width * .4, y + height / 2);
    await page.mouse.down();
    await expect(track).toHaveCSS('height', '22px');
    await expect(control).toHaveCSS('outline-style', 'none');
    await expect.poll(() => track.evaluate(el => getComputedStyle(el, '::after').scale)).toBe('0');
    // The fill stops directly under the pointer, with no rounded cap at the join.
    const fill = await track.locator('span').evaluate(el => {
      const style = getComputedStyle(el, '::before');
      return { width: parseFloat(style.width), radius: style.borderRadius, color: style.backgroundColor };
    });
    expect(Math.abs(fill.width - width * .4)).toBeLessThan(1);
    expect(fill.radius).toBe('0px');
    await page.mouse.up();
    await expect(track).toHaveCSS('height', '14px');
    await expect.poll(() => track.evaluate(el => {
      const thumb = getComputedStyle(el, '::after');
      return [thumb.width, thumb.height, thumb.borderWidth, thumb.borderColor, thumb.backgroundColor, thumb.scale];
    })).toEqual(['20px', '20px', '2px', fill.color, colorScheme === 'dark' ? 'rgb(1, 1, 2)' : 'rgb(252, 252, 255)', 'none']);
    await slider.press('ArrowRight');
    await expect(control).toHaveCSS('outline-style', 'solid');
  });
}

test('seamless blur preview settles on release and respects keyboard stops', async ({ page }) => {
  await page.goto('/settings');
  await page.getByRole('button', { name: /^Blur effects/ }).click();
  const slider = page.getByRole('slider', { name: 'Strength' });
  const bounds = (await slider.boundingBox())!;
  const y = bounds.y + bounds.height / 2;
  await page.mouse.move(bounds.x + bounds.width - 9, y);
  await page.mouse.down();
  const track = (await page.locator('.ui-seek-track').boundingBox())!;
  await page.mouse.move(track.x + track.width * .43, y, { steps: 8 });
  await expect(page.locator('.ui-seek-track')).toHaveCSS('height', '22px');
  const value = Number(await slider.inputValue());
  expect(value).toBeGreaterThan(56);
  expect(value).toBeLessThan(59);
  await expect(page.locator('.ui-blur-preview span')).toHaveCSS('filter', /^blur\(8\./);
  await page.mouse.up();
  await expect(slider).toHaveValue('55');
  await expect(page.locator('.ui-seek-track')).toHaveCSS('height', '14px');
  await slider.press('ArrowRight');
  await expect(slider).toHaveValue('60');
  await page.getByRole('button', { name: 'Cancel' }).click();
  await expect(page.getByRole('button', { name: /^Blur effects/ })).toContainText('100%');
});

test('button shapes persist and highlight flat dialog actions', async ({ page }) => {
  await page.goto('/settings');
  await page.locator('label[for=button-shapes]').click();
  await page.reload();
  // Wait for the hydrated preferences before checking the restored switch.
  // WebKit can expose the streamed, unchecked markup during reload.
  await expect(page.locator('main .theme-card-preview').first()).toBeVisible();
  await expect(page.locator('#button-shapes')).toHaveCount(1);
  await expect(page.locator('#button-shapes')).toBeChecked();
  await page.getByRole('button', { name: /^Blur effects/ }).click();
  await expect(page.getByRole('button', { name: 'Apply' })).not.toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
});

test('chip groups wrap, dismiss and return to one row on narrow screens', async ({ page }) => {
  await page.setViewportSize({ width: 350, height: 760 });
  await page.goto('/playground');
  const group = page.getByRole('group', { name: 'Topics' });
  await group.getByRole('button', { name: 'Expand filters' }).click();
  const chip = group.getByRole('button', { name: 'Tutorials' });
  await chip.click();
  await expect(chip).toHaveAttribute('aria-pressed', 'true');
  await group.getByRole('button', { name: 'Collapse filters' }).click();
  await expect(chip).toBeInViewport();
  await chip.click();
  await expect(group.getByRole('button', { name: 'All', exact: true })).toHaveAttribute('aria-pressed', 'true');
});

test('sheets stay at the bottom and enclose the full checkbox target', async ({ page }) => {
  await page.goto('/playground');
  await page.getByRole('button', { name: /^Blur effects/ }).click();
  const sheet = page.getByRole('dialog');
  for (const width of [862, 1440, 390]) {
    await page.setViewportSize({ width, height: 860 });
    await expect.poll(() => sheet.evaluate(dialog => {
      const bounds = dialog.getBoundingClientRect();
      const title = dialog.querySelector('h2')!;
      const target = dialog.querySelector('.ui-compound')!.getBoundingClientRect();
      const row = dialog.querySelector('label[data-row-kind=checkbox]')!.getBoundingClientRect();
      return { gap: innerHeight - bounds.bottom, title: title.getBoundingClientRect().top - bounds.top + parseFloat(getComputedStyle(title).paddingTop), inset: target.left - row.left,
        left: row.left - bounds.left, right: bounds.right - row.right };
    })).toEqual({ gap: expect.closeTo(width < 600 ? 8 : 16, 0), title: expect.closeTo(width < 600 ? 36 : 24, 0),
      inset: 12, left: 12, right: 12 });
  }
});

test('rail labels support hover and the drawer teaches resizing once', async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 820 });
  await page.goto('/playground');
  const nav = page.locator('.desktop-nav');
  await nav.locator('a[href="/contact"]').hover();
  const hint = page.locator('.ui-hint');
  await expect(hint).toHaveText('Contact');
  await page.keyboard.press('Escape');
  await expect(hint).toHaveCount(0);
  const expand = nav.getByRole('button', { name: 'Expand navigation' });
  await expand.click();
  await expect(hint).toContainText('Drag this edge');
  await page.keyboard.press('Escape');
  await expect(hint).toHaveCount(0);
  await expect(expand).toBeVisible();
  expect(await page.evaluate(() => localStorage.getItem('drawerResizeTipSeen'))).toBe('true');
});

test('the home suggestion remembers dismissal independently of Playground', async ({ page }) => {
  await page.goto('/');
  const dismiss = page.getByRole('button', { name: 'Dismiss suggestion' });
  await expect(page.locator('.ui-suggestion')).toBeVisible();
  await dismiss.click();
  await expect(page.locator('.ui-suggestion')).toHaveCount(0);
  await page.reload();
  // The streamed fallback also has .main-content. Wait for the hydrated home
  // section before checking a suggestion that only appears after hydration.
  await expect(page.locator('.home-facts-list:visible')).toHaveCSS('clip-path', /^path\(/);
  expect(await page.evaluate(() => localStorage.getItem('discordPopupDismissed'))).toBe('1');
  await expect(dismiss).toHaveCount(0);
  await page.goto('/playground');
  await expect(dismiss).toBeVisible();
  await expect(page.locator('.discord-banner')).toHaveCount(0);
});

test('switching to selection keeps the pressed flag and its action in view', async ({ page }) => {
  await page.setViewportSize({ width: 350, height: 740 });
  await page.goto('/settings/feature-flags');
  const target = page.locator('[data-select-key]').last();
  await expect(target).toBeVisible();
  await target.evaluate(element => element.scrollIntoView({ block: 'center', behavior: 'instant' }));
  await expect(target).toBeInViewport();
  const before = await target.boundingBox();
  await target.dispatchEvent('pointerdown', { pointerType: 'touch', isPrimary: true, pointerId: 9, button: 0 });
  const action = page.getByRole('button', { name: 'Reset selected' });
  await expect(action).toBeInViewport();
  const checked = page.locator('.feature-flags label:has(:checked) .ui-row-title > span');
  await expect(checked).toBeInViewport();
  expect(Math.abs((await checked.boundingBox())!.y - before!.y)).toBeLessThan(3);
  await page.keyboard.press('Escape');
  await expect(target).toBeInViewport();
  expect(Math.abs((await target.boundingBox())!.y - before!.y)).toBeLessThan(3);
});

test('slider variants fill their panel and keep the disabled level in sync', async ({ page }) => {
  await page.setViewportSize({ width: 862, height: 1038 });
  await page.goto('/playground');
  const panel = page.locator('.panel').filter({ has: page.getByRole('slider', { name: 'Intensity' }) });
  const tracks = panel.locator('.ui-seek-track');
  await expect(tracks).toHaveCount(3);
  const available = await panel.evaluate(el => {
    const style = getComputedStyle(el);
    return el.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
  });
  for (const track of await tracks.all()) {
    expect(Math.abs((await track.boundingBox())!.width - (available - 6))).toBeLessThan(1);
  }
  await expect(tracks.first()).toHaveCSS('height', '3px');
  await expect(tracks.nth(1).locator('.ui-seek-ticks i')).toHaveCount(6);
  await panel.getByRole('slider', { name: 'Intensity' }).press('ArrowRight');
  const disabled = panel.getByRole('slider', { name: 'Preview level' });
  await expect(disabled).toBeDisabled();
  await expect(disabled).toHaveValue('4');
  await panel.getByRole('slider', { name: 'Volume' }).press('End');
  await expect(panel.locator('[data-warning]')).toHaveCount(1);
  await expect.poll(() => tracks.first().evaluate(el => [
    getComputedStyle(el, '::after').borderColor,
    getComputedStyle(el.firstElementChild!, '::before').backgroundColor,
  ])).toEqual(['rgb(230, 91, 23)', 'rgb(230, 91, 23)']);
});

test('a downward drag dismisses a sheet from content only at the scroll boundary', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 740 });
  await page.goto('/settings');
  await page.getByRole('button', { name: /^Blur effects/ }).click();
  const body = page.locator('.ui-dialog-body');
  await body.evaluate(el => { el.style.maxHeight = '160px'; el.scrollTop = 12; });
  const drag = async () => {
    // Start on the preview. The switch above it owns its own pointer gestures.
    const bounds = (await body.locator('.ui-blur-preview').boundingBox())!;
    await page.mouse.move(bounds.x + 66, bounds.y + 25);
    await page.mouse.down();
    await page.mouse.move(bounds.x + 66, bounds.y + 165, { steps: 6 });
    await page.mouse.up();
  };
  await drag();
  await expect(body).toBeVisible();
  await body.evaluate(el => { el.scrollTop = 0; });
  await drag();
  await expect(body).toHaveCount(0);
});

test('dragging a held override extends and reverses the selection range', async ({ page }) => {
  await page.setViewportSize({ width: 470, height: 1000 });
  await page.goto('/settings/feature-flags');
  await page.getByRole('button', { name: 'Overridden', exact: true }).click();
  const list = page.locator('#main-content .feature-flags');
  const rows = list.locator('[data-select-key]');
  await expect(rows).toHaveCount(3);
  await list.evaluate(el => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
  const pointer = { pointerType: 'touch', isPrimary: true, pointerId: 4, button: 0 };
  const count = page.locator('.ui-context-bar [role=status]');
  await rows.first().dispatchEvent('pointerdown', pointer);
  await expect(count).toHaveText('1 selected');
  for (const index of [2, 1, 0]) {
    const rect = (await rows.nth(index).boundingBox())!;
    await list.dispatchEvent('pointermove', { ...pointer, clientY: rect.y + rect.height / 2 });
    await expect(count).toHaveText(`${index + 1} selected`);
  }
  await list.dispatchEvent('pointerup', pointer);
  await expect(list.locator('input:checked')).toHaveCount(1);
});

test('Sites and tools expands into one flush list with matching section gaps', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('developer-options-enabled', 'true'));
  await page.goto('/settings');
  const toggle = page.getByRole('button', { name: 'Sites and tools' });
  const group = page.locator('.ui-expand').filter({ has: toggle });
  const links = group.getByRole('link');
  const body = group.locator(':scope > div');
  const developer = page.locator('a[href="/playground"]');
  const about = page.locator('a[href="/settings/about"]');
  for (const width of [390, 1100]) {
    await page.setViewportSize({ width, height: 840 });
    await expect(toggle).toBeVisible();
    await expect(body).toHaveJSProperty('inert', true);
    await toggle.click();
    await expect(body).toHaveJSProperty('inert', false);
    await expect(links).toHaveCount(6);
    await expect(group.getByRole('link', { name: /Admin site/ })).toHaveAttribute('href', 'https://admin.tjg.gg');
    await expect(group.getByRole('link', { name: /Sanity Studio/ })).toHaveAttribute('href', 'https://studio.tjg.gg');
    await expect.poll(() => body.evaluate(el => el.clientHeight === el.scrollHeight && el.clientHeight > 0)).toBe(true);
    const rect = (locator: typeof group) => locator.evaluate(el => el.getBoundingClientRect().toJSON());
    const header = await rect(toggle);
    const panel = await rect(group);
    const before = await rect(developer);
    const after = await rect(about);
    expect(panel.y - before.bottom).toBeCloseTo(after.y - panel.bottom, 1);
    let bottom = header.bottom;
    for (const link of await links.all()) {
      const row = await rect(link);
      expect(row.x).toBeCloseTo(panel.x, 1);
      expect(row.width).toBeCloseTo(panel.width, 1);
      expect(row.y).toBeCloseTo(bottom, 1);
      bottom = row.bottom;
    }
    expect(bottom).toBeCloseTo(panel.bottom, 1);
    await toggle.click();
    await expect(body).toHaveJSProperty('inert', true);
    await expect.poll(async () => (await rect(group)).height).toBeCloseTo(header.height, 1);
  }
});

test('wide Settings opens Feature Flags and About as full pages', async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 800 });
  await page.addInitScript(() => localStorage.setItem('developer-options-enabled', 'true'));
  await page.goto('/settings');
  const content = page.locator('.settings-page .main-content');
  const theme = page.getByRole('radiogroup', { name: 'Theme' });
  await expect(theme).toBeVisible();
  const settings = (await content.boundingBox())!;
  for (const path of ['feature-flags', 'about']) {
    await page.locator(`a[href="/settings/${path}"]`).click();
    await expect(page).toHaveURL(new RegExp(`/settings/${path}$`));
    await expect(theme).toHaveCount(0);
    await expect(page.locator('a[href="/playground"]')).toHaveCount(0);
    await expect(content).toBeVisible();
    const detail = (await content.boundingBox())!;
    expect(detail.x).toBeCloseTo(settings.x, 0);
    expect(detail.width).toBeCloseTo(settings.width, 0);
    if (path === 'feature-flags') {
      const field = (await page.locator('#main-content .post-search-bar').boundingBox())!;
      expect(Math.abs(field.x + field.width / 2 - detail.x - detail.width / 2)).toBeLessThan(2);
    }
    await page.getByRole('link', { name: 'Back', exact: true }).click();
    await expect(page).toHaveURL(/\/settings$/);
    await expect(theme).toBeVisible();
  }
});

test('selection supports shift, keyboard shortcuts and mouse range dragging', async ({ page }) => {
  await page.setViewportSize({ width: 600, height: 960 });
  await page.goto('/settings/feature-flags');
  await page.getByRole('button', { name: 'Overridden', exact: true }).click();
  await page.getByRole('button', { name: 'Select overrides' }).click();
  const rows = page.locator('.feature-flags [data-select-key]');
  await expect(rows).toHaveCount(3);
  const count = page.locator('.ui-context-bar [role=status]');
  await rows.first().click();
  await rows.last().click({ modifiers: ['Shift'] });
  await expect(count).toHaveText('3 selected');
  await page.getByRole('button', { name: 'Clear', exact: true }).click();
  const first = (await rows.first().boundingBox())!;
  const last = (await rows.last().boundingBox())!;
  await page.mouse.move(first.x + 5, first.y + 6);
  await page.mouse.down();
  await page.mouse.move(first.x + 5, last.y + 6, { steps: 10 });
  await page.mouse.up();
  await expect(count).toHaveText('3 selected');
  await page.getByRole('button', { name: 'Clear', exact: true }).click();
  await page.locator('.feature-flags input').first().press('Shift+ArrowDown');
  await expect(count).toHaveText('2 selected');
  await page.keyboard.press('Control+a');
  await expect(count).toHaveText('3 selected');
});

test('contact actions adapt to available space and a held icon only shows a hint', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 730 });
  await page.goto('/contact');
  const more = page.getByRole('button', { name: 'More actions' });
  await expect(more).toBeVisible();
  const touch = { pointerType: 'touch', isPrimary: true, pointerId: 4, button: 0 };
  await more.dispatchEvent('pointerdown', touch);
  await expect(page.getByRole('tooltip')).toHaveText('More actions');
  await more.dispatchEvent('pointerup', touch);
  await more.dispatchEvent('click', { detail: 1 });
  await expect(page.getByRole('menu')).toHaveCount(0);
  await more.click();
  await expect(page.getByRole('menuitem', { name: 'Copy contact link' })).toBeVisible();
  await page.keyboard.press('Escape');
  await page.setViewportSize({ width: 960, height: 850 });
  await expect(more).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Copy contact link' })).toBeVisible();
  await page.getByRole('button', { name: /^Email/ }).click();
  await expect(page.getByRole('link', { name: 'Compose' })).toHaveAttribute('href', /^mailto:/);
});

test('swiping a snackbar dismisses it without applying Undo', async ({ page }) => {
  await page.goto('/playground');
  await page.getByRole('button', { name: 'Select options' }).click();
  await page.getByRole('checkbox', { name: 'Notifications', exact: true }).click();
  await page.getByRole('button', { name: 'Remove selected' }).click();
  const bar = page.locator('.ui-snackbar');
  await expect(bar).toBeVisible();
  const box = (await bar.boundingBox())!;
  await page.mouse.move(box.x + 12, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width * .7, box.y + box.height / 2, { steps: 6 });
  await page.mouse.up();
  await expect(bar).toHaveCount(0);
  await expect(page.getByRole('progressbar', { name: 'Options remaining' })).toHaveAttribute('aria-valuenow', '2');
});

test('adaptive blur recommendation remembers dismissal and respects the saved setting', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('blurAdaptive', 'false'));
  await page.goto('/settings');
  const card = page.getByRole('complementary', { name: /Reduce blur automatically/ });
  await expect(card).toBeVisible();
  await card.getByRole('button', { name: 'Dismiss suggestion' }).click();
  await expect(card).toHaveCount(0);
  await page.reload();
  await expect(page.getByRole('button', { name: /^Blur effects/ })).toBeVisible();
  await expect(card).toHaveCount(0);
  expect(await page.evaluate(() => localStorage.getItem('blurAdaptive'))).toBe('false');
});

test('spinners overlap the trigger and keep the current option focused', async ({ page, context, baseURL }) => {
  await context.addCookies([{ name: 'ff-one-ui-sans-flex-enabled', value: 'true', url: baseURL! }]);
  await page.route(/\/fonts\/(?:flex-(?:western|extended)-[a-f0-9]+|OneUISansFlex-(?:Latin|VF))\.woff2/, route => route.fulfill({
    path: 'public/fonts/oneuisans-subset.woff2', contentType: 'font/woff2',
  }));
  await page.goto('/playground');
  const spinner = page.getByRole('button', { name: 'Specimen', exact: true });
  await expect(page.locator('.top-app-bar')).toHaveAttribute('data-layout-ready', 'true');
  await spinner.click();
  const menu = page.getByRole('menu', { name: 'Specimen' });
  await expect(menu.getByRole('menuitemradio', { checked: true })).toBeFocused();
  const button = (await spinner.boundingBox())!;
  const popup = (await menu.boundingBox())!;
  expect(popup.y).toBeLessThan(button.y + button.height);
  expect(popup.y + popup.height).toBeGreaterThan(button.y);
  await page.keyboard.press('Escape');
  await expect(spinner).toBeFocused();
});

test('one finger scrolls a sheet to the top and then moves the sheet', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', 'Uses Chrome touch input dispatch');
  await page.setViewportSize({ width: 390, height: 740 });
  await page.goto('/settings');
  await page.getByRole('button', { name: /^Blur effects/ }).click();
  const body = page.locator('.ui-dialog-body');
  await body.evaluate(el => { el.style.maxHeight = '160px'; el.scrollTop = 48; });
  const box = (await body.boundingBox())!;
  const client = await page.context().newCDPSession(page);
  const finger = (offset: number) => [{ x: box.x + 60, y: box.y + 16 + offset }];
  await client.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: finger(0) });
  for (const distance of [12, 26, 40, 52, 72, 96, 130, 165]) {
    await client.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: finger(distance) });
  }
  await expect(body).toHaveJSProperty('scrollTop', 0);
  await expect(page.locator('dialog')).toHaveAttribute('data-dragging', '');
  await client.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await expect(body).toHaveCount(0);
});

test('blur presets remain usable above a compact sheet and cancel discards edits', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 630 });
  await page.goto('/settings');
  const details = page.getByRole('button', { name: /^Blur effects/ });
  await details.click();
  const dialog = page.getByRole('dialog');
  const slider = dialog.getByRole('slider');
  const preset = dialog.getByRole('button', { name: 'Strength preset' });
  await preset.click();
  const medium = page.getByRole('menuitemradio', { name: 'Medium' });
  await expect(medium).toBeInViewport();
  await medium.click();
  await expect(slider).toHaveValue('50');
  await dialog.getByRole('button', { name: 'Increase Strength' }).click();
  await expect(slider).toHaveValue('55');
  await dialog.getByRole('button', { name: 'Reset', exact: true }).click();
  await expect(slider).toHaveValue('100');
  await dialog.getByText('Use blur', { exact: true }).click();
  await expect(dialog.getByRole('switch')).not.toBeChecked();
  await expect(slider).toBeDisabled();
  await expect(preset).toBeDisabled();
  await dialog.getByRole('button', { name: 'Cancel' }).click();
  await expect(page.getByRole('switch', { name: 'Blur effects' })).toBeChecked();
});

test('custom accent shares RGB and hex drafts, validates and resets on preset selection', async ({ page, context, baseURL }) => {
  await context.addCookies([{ name: 'ff-custom-accent-color-enabled', value: 'true', url: baseURL! }]);
  await page.goto('/settings');
  const custom = page.getByRole('button', { name: /^Custom color/ });
  await custom.click();
  const dialog = page.getByRole('dialog');
  await dialog.getByRole('slider', { name: 'Red' }).press('End');
  await dialog.getByRole('tab', { name: 'Hex code' }).click();
  const hex = dialog.getByRole('textbox', { name: 'Hex color' });
  await expect(hex).toHaveValue(/^#ff/i);
  const apply = dialog.getByRole('button', { name: 'Apply' });
  await hex.fill('#12');
  await expect(apply).toBeDisabled();
  await hex.fill('#ffffff');
  await apply.click();
  await expect(custom).toContainText('#FFFFFF');
  await page.reload();
  await expect(custom).toContainText('#FFFFFF');
  const root = page.locator('html');
  await expect(root).toHaveCSS('--accent', '#ffffff');
  await expect(root).not.toHaveCSS('--accent-control', '#ffffff');
  await custom.click();
  await dialog.getByRole('slider', { name: 'Green' }).press('Home');
  await dialog.getByRole('button', { name: 'Cancel' }).click();
  await expect(custom).toContainText('#FFFFFF');
  await page.locator('.accent-color-selection label').first().click();
  await expect(root).toHaveCSS('--accent', '#387aff');
  expect(await page.evaluate(() => localStorage.getItem('customAccent'))).toBeNull();
});

test('flag type filters apply together, cancel independently and expose 48px chip targets', async ({ page }) => {
  await page.goto('/settings/feature-flags');
  const chips = page.locator('.ui-flag-filters .ui-chip');
  await expect(chips.first()).toHaveCSS('height', '48px');
  const pill = await chips.nth(1).evaluate(el => {
    const style = getComputedStyle(el, '::before');
    return [style.height, style.borderRadius, getComputedStyle(el).borderTopWidth];
  });
  expect(pill).toEqual(['32px', '999px', '0px']);
  await expect(page.locator('.ui-caption:visible').filter({ hasText: 'Override this site' })).toBeVisible();
  await chips.nth(1).click({ position: { x: 26, y: 4 } });
  await expect(chips.nth(1)).toHaveAttribute('aria-pressed', 'true');
  await chips.first().click();
  const open = page.getByRole('button', { name: /^Flag types/ });
  const rows = page.locator('.feature-flags .ui-row');
  await expect(rows.first()).toBeVisible();
  const total = await rows.count();
  const dialog = page.getByRole('dialog');
  await open.click();
  await dialog.getByRole('checkbox', { name: 'Switches' }).uncheck();
  await dialog.getByRole('button', { name: 'Cancel' }).click();
  await expect(rows).toHaveCount(total);
  await open.click();
  await dialog.getByRole('checkbox', { name: 'Switches' }).uncheck();
  await dialog.getByRole('button', { name: 'Apply' }).click();
  await expect.poll(() => rows.count()).toBeLessThan(total);
  await expect(rows.first()).toBeVisible();
  await open.click();
  await dialog.getByRole('button', { name: 'Select all' }).click();
  await dialog.getByRole('button', { name: 'Apply' }).click();
  await expect(rows).toHaveCount(total);
});

test('About version accepts keyboard activation and returns focus after cancellation', async ({ page }) => {
  await page.goto('/settings/about');
  const version = page.getByRole('button', { name: /^Version/ });
  await expect(page.locator('html')).toHaveAttribute('data-progressive-blur', 'true');
  for (let i = 0; i < 7; i++) await version.press(i % 2 ? 'Enter' : 'Space');
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(version).toBeFocused();
});

test('Back to top pauses hiding on focus and returns keyboard navigation to main', async ({ page }) => {
  await page.goto('/playground');
  const top = page.locator('.ui-go-to-top');
  await expect(top).toBeAttached();
  await page.evaluate(() => window.scrollTo(0, 950));
  await expect(top).toHaveAttribute('data-visible', 'true');
  await top.focus();
  await page.waitForTimeout(1650);
  await expect(top).toHaveAttribute('data-visible', 'true');
  await top.blur();
  await expect(top).toHaveAttribute('aria-hidden', 'true');
  await page.evaluate(() => window.scrollTo(0, 1200));
  await expect(top).toHaveAttribute('data-visible', 'true');
  await top.press('Enter');
  await expect(page.locator('#main-content')).toBeFocused();
  await expect(page.locator('.top-app-bar')).toHaveAttribute('data-appbar-phase', 'collapsed');
  await expect(top).toHaveAttribute('aria-hidden', 'true');
});

test('article search shields the hint from sharp text in WebKit', async ({ page, context, baseURL, browserName }) => {
  await context.addCookies([{ name: 'ff-in-post-search-bar-enabled', value: 'true', url: baseURL! }]);
  await page.setViewportSize({ width: 980, height: 800 });
  await page.goto('/blog/oneui-design-kit');
  const bar = page.locator('.post-reader .post-search-bar');
  const input = page.getByRole('combobox', { name: 'Search in post' });
  for (const colorScheme of ['dark', 'light'] as const) {
    await page.emulateMedia({ colorScheme });
    await expect(page.locator('html')).toHaveAttribute('data-theme', colorScheme);
    for (const focused of [false, true]) {
      if (focused) await input.focus();
      else await input.blur();
      if (browserName === 'webkit') {
        await expect(bar).toHaveCSS('backdrop-filter', 'none');
        await expect(bar).toHaveCSS('background-color', colorScheme === 'dark' ? 'rgb(37, 37, 40)' : 'rgb(252, 252, 255)');
      } else {
        await expect(bar).toHaveCSS('backdrop-filter', /blur\(/);
      }
    }
  }
});

test('desktop search keeps the compensated glass tone across themes', async ({ page }) => {
  await page.setViewportSize({ width: 980, height: 800 });
  await page.goto('/settings/feature-flags');
  await page.addStyleTag({ content: 'body::before { content:""; position:fixed; inset:0; background:var(--sample); z-index:1; }' });
  const search = page.locator('#main-content .post-search-bar');
  for (const colorScheme of ['light', 'dark'] as const) {
    await page.emulateMedia({ colorScheme });
    await expect(page.locator('html')).toHaveAttribute('data-theme', colorScheme);
    await page.evaluate(scheme => document.body.style.setProperty('--sample', scheme === 'dark' ? '#151517' : '#f0f0f3'), colorScheme);
    const shot = await search.screenshot({ scale: 'css' });
    const pixel = await sharp(shot).removeAlpha().extract({ left: 315, top: 24, width: 1, height: 1 }).raw().toBuffer();
    const expected = colorScheme === 'dark' ? [38, 38, 40] : [251, 251, 253];
    expected.forEach((channel, i) => expect(Math.abs(pixel[i] - channel)).toBeLessThanOrEqual(3));
  }
});

test('flag suggestions complete description searches and clearing keeps the hint still', async ({ page }) => {
  await page.goto('/settings/feature-flags');
  await expect(page.locator('.sesl-toolbar-subtitle')).toHaveText('3 local overrides');
  const search = page.getByRole('searchbox', { name: 'Search flags' });
  await page.keyboard.press('Control+k');
  await expect(search).toBeFocused();
  const hint = page.locator('.ui-search-hint');
  await expect(hint).toBeVisible();
  await expect(hint.locator('span')).toHaveCSS('animation-name', 'none');
  await search.fill('preview normal');
  const option = page.getByRole('option', { name: /Blog content/ });
  await expect(option).toBeVisible();
  const match = page.locator('.feature-flags .ui-row-summary mark').first();
  await expect(match).toHaveText('Preview');
  expect(await match.evaluate(el => getComputedStyle(el).color !== getComputedStyle(el.parentElement!).color)).toBe(true);
  await search.press('ArrowDown');
  await expect(option).toHaveAttribute('aria-selected', 'true');
  await search.press('Enter');
  await expect(search).toHaveValue('Blog content');
  await expect(option).toHaveCount(0);
  await page.getByRole('button', { name: 'Clear search' }).click();
  await expect(hint).toHaveAttribute('data-typed', 'true');
  await search.fill('no matches for this');
  await expect(page.locator('.feature-flags .ui-empty-state')).toBeVisible();
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Clear filters' }).click();
  await expect(page.locator('.feature-flags .ui-row').first()).toBeVisible();
});

test('flag swipe resets only on release past the threshold and Undo restores the row', async ({ page }) => {
  await page.goto('/settings/feature-flags');
  await page.getByRole('button', { name: 'Overridden', exact: true }).click();
  const rows = page.locator('.feature-flags .ui-row');
  await expect(rows).toHaveCount(3);
  const text = rows.first().locator('[data-select-key]');
  const key = await text.getAttribute('data-select-key');
  const finger = { pointerType: 'touch', isPrimary: true, pointerId: 22, button: 0, clientY: 200 };
  for (const end of ['pointercancel', 'pointerup']) {
    await text.dispatchEvent('pointerdown', { ...finger, clientX: 260 });
    await text.dispatchEvent('pointermove', { ...finger, clientX: 222 });
    await expect(rows.first()).not.toHaveAttribute('data-armed', '');
    await text.dispatchEvent('pointermove', { ...finger, clientX: 60 });
    await expect(rows.first()).toHaveAttribute('data-armed', '');
    await expect(rows).toHaveCount(3);
    await text.dispatchEvent(end, { ...finger, clientX: 60 });
    await expect(rows).toHaveCount(end === 'pointercancel' ? 3 : 2);
  }
  await page.getByRole('button', { name: 'Undo' }).click();
  await expect(text).toHaveAttribute('data-select-key', key!);
  await page.getByRole('button', { name: 'Select overrides' }).click();
  await page.getByRole('checkbox', { name: 'Select all', exact: true }).check();
  await expect(page.getByRole('progressbar', { name: 'Selected items' })).toHaveAttribute('aria-valuenow', '3');
});

test('spectrum, brightness and swatches share a draft and only applied colors become recent', async ({ page, context, baseURL }) => {
  await context.addCookies([{ name: 'ff-custom-accent-color-enabled', value: 'true', url: baseURL! }]);
  await page.goto('/settings');
  const open = page.getByRole('button', { name: /^Custom color/ });
  await open.click();
  const dialog = page.getByRole('dialog');
  await dialog.getByRole('button', { name: '#FF6B6B' }).click();
  await dialog.getByRole('tab', { name: 'Spectrum' }).click();
  const pad = dialog.locator('.ui-spectrum-pad');
  await pad.scrollIntoViewIfNeeded();
  const box = (await pad.boundingBox())!;
  await page.mouse.move(box.x + box.width / 3, box.y + 1);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width / 3, box.y + box.height + 4, { steps: 6 });
  await page.mouse.up();
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole('slider', { name: 'Saturation' })).toHaveValue('100');
  await dialog.getByRole('slider', { name: 'Hue' }).press('Home');
  await dialog.getByRole('slider', { name: 'Brightness' }).press('End');
  await dialog.getByRole('tab', { name: 'Hex code' }).click();
  await expect(dialog.getByRole('textbox')).toHaveValue('#ff0000');
  await dialog.getByRole('button', { name: 'Apply' }).click();
  await open.click();
  await expect(dialog.getByRole('group', { name: 'Recent colors' }).getByRole('button')).toHaveCount(1);
  await dialog.getByRole('button', { name: '#FF6B6B' }).click();
  await dialog.getByRole('button', { name: 'Cancel' }).click();
  await expect(open).toContainText('#FF0000');
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('recentAccentColors')!))).toEqual(['#ff0000']);
});

test('three dialog actions stack on narrow screens and restore equal widths after rotation', async ({ page }) => {
  await page.setViewportSize({ width: 300, height: 680 });
  await page.goto('/settings/feature-flags');
  await page.getByRole('button', { name: /^Flag types/ }).click();
  const bar = page.locator('.ui-dialog-actions');
  await expect(bar).toHaveAttribute('data-stacked', '');
  await expect(page.getByRole('progressbar', { name: 'Flag types selected' })).toBeVisible();
  await page.setViewportSize({ width: 820, height: 480 });
  await expect(bar).not.toHaveAttribute('data-stacked', '');
  const widths = await bar.locator('button').evaluateAll(buttons => buttons.map(b => b.clientWidth));
  expect(Math.max(...widths) - Math.min(...widths)).toBeLessThanOrEqual(1);
});

test('semantic hint animation stops on input and does not replay on clear', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/settings/feature-flags');
  await expect(page.locator('.sesl-toolbar-subtitle')).toBeAttached();
  await page.keyboard.press('Control+k');
  const input = page.getByRole('searchbox', { name: 'Search flags' });
  const hint = page.locator('.ui-search-hint > span');
  await expect(input).toBeFocused();
  await expect(hint).toHaveCSS('animation-name', 'hint-reveal');
  expect(await hint.evaluate(el => getComputedStyle(el, '::after').animationName)).toBe('hint-sweep');
  await input.fill(' ');
  await expect(hint).toHaveCount(0);
  await input.fill('');
  await expect(hint).toHaveCSS('animation-name', 'none');
});

test('Spotify card stays mounted through pause and resume', async ({ page }) => {
  await page.goto('/playground#activity-cards');
  const demo = page.locator('#activity-cards');
  const player = demo.getByRole('listitem').filter({ hasText: 'Back To U' });
  await expect(player).toBeVisible();
  const original = await player.evaluateHandle(element => element);
  for (const [action, heading] of [['Pause', 'Paused'], ['Resume', 'Listening to']]) {
    await demo.getByRole('button', { name: action, exact: true }).click();
    await expect(demo.getByRole('heading', { name: heading, exact: true })).toBeVisible();
    expect(await player.evaluate((element, previous) => element === previous, original)).toBe(true);
  }
});

test('playground media controls retain state and keep contact actions independent', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/playground');
  const demos = page.locator('.playground-media');
  const views = demos.getByRole('radiogroup', { name: 'Preview view' });
  await views.getByLabel('Home').press('ArrowRight');
  await expect(views.getByLabel('Apps')).toBeChecked();

  const alex = demos.getByRole('button', { name: /Alex Morgan/ });
  await alex.click();
  await demos.getByRole('button', { name: 'Message', exact: true }).click();
  await expect(alex).toHaveAttribute('aria-expanded', 'true');
  await demos.getByRole('button', { name: /Sam Lee/ }).click();
  await expect(alex).toHaveAttribute('aria-expanded', 'false');

  const film = demos.getByRole('group', { name: 'Project images' });
  const strip = film.locator('.oneui-film-rail');
  await strip.evaluate(el => el.scrollBy({ left: 3 * el.firstElementChild!.clientWidth, behavior: 'instant' }));
  await expect(film.getByRole('button').nth(3)).toHaveAttribute('aria-current', 'true');
  await expect(film.getByRole('img')).toHaveAccessibleName('One UI alternative design');
  await film.getByRole('button').nth(3).press('End');
  await expect(film.getByRole('img')).toHaveAccessibleName('YouTube Music design');
  await page.setViewportSize({ width: 1200, height: 900 });
  await expect(film.getByRole('button').last()).toHaveAttribute('aria-current', 'true');
  await expect(views.getByLabel('Apps')).toBeChecked();
});

test('blog search animates both ways and fades only the overflowing chip edges', async ({ page, context, baseURL }) => {
  await context.addCookies([{ name: 'ff-blog-content-edition', value: 'college', url: baseURL! }]);
  await page.setViewportSize({ width: 810, height: 820 });
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/blog');
  const bar = page.locator('.floating-search-bar');
  const input = page.getByRole('textbox', { name: 'Search blog' });
  await expect(bar).toHaveCSS('width', '440px');
  // Freeze the panel at the first frame without pausing the field's expansion.
  const pause = await page.addStyleTag({ content: `
    .search-panel, .search-panel::before, .search-panel-content > [role=group] {
      animation-play-state: paused !important;
    }
  ` });
  const widths = () => bar.evaluate(async el => {
    const animation = el.getAnimations().find(a => a instanceof CSSTransition && a.transitionProperty === 'max-width');
    if (!animation) return [];
    animation.pause();
    animation.currentTime = 100;
    const middle = el.getBoundingClientRect().width;
    animation.finish();
    return [middle, el.getBoundingClientRect().width];
  });
  await input.focus();
  const [opening, expanded] = await widths();
  expect(opening).toBeGreaterThan(440);
  expect(opening).toBeLessThan(expanded);
  const panel = page.locator('.search-panel');
  await expect(panel).toHaveCSS('opacity', '1');
  const backdrop = await panel.evaluate(el => {
    const style = getComputedStyle(el, '::before');
    return [style.opacity, style.backdropFilter];
  });
  expect(backdrop).toEqual(['1', expect.stringContaining('blur(')]);
  // The last row enters from below. Its bottom edge must be inside the
  // animated clip even before the chips have reached their resting position.
  const sortRow = page.getByRole('group', { name: 'Sort by' });
  const bottomVisible = await sortRow.evaluate(row => {
    const animation = row.getAnimations().find(a => a instanceof CSSAnimation && a.animationName === 'search-panel-in')!;
    animation.currentTime = 45;
    const chip = row.querySelector('button')!;
    const rect = chip.getBoundingClientRect();
    return chip.contains(document.elementFromPoint(rect.left + rect.width / 2, rect.bottom - 1));
  });
  expect(bottomVisible).toBe(true);
  await pause.evaluate(style => { style.parentNode?.removeChild(style); });
  const chips = page.locator('.search-panel-chips').first();
  const edges = () => chips.evaluate(el => [el.hasAttribute('data-more-left'), el.hasAttribute('data-more-right')]);
  await expect.poll(edges).toEqual([false, true]);
  await expect(chips).toHaveCSS('mask-image', /linear-gradient/);
  await chips.evaluate(el => { el.scrollLeft = (el.scrollWidth - el.clientWidth) / 2; });
  await expect.poll(edges).toEqual([true, true]);
  await chips.evaluate(el => { el.scrollLeft = el.scrollWidth; });
  await expect.poll(edges).toEqual([true, false]);
  await input.press('Escape');
  const [closing, collapsed] = await widths();
  expect(closing).toBeLessThan(expanded);
  expect(closing).toBeGreaterThan(440);
  expect(collapsed).toBe(440);
});
