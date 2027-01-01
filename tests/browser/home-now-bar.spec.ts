import { expect, test } from '@playwright/test';

test.beforeEach(async ({ context, baseURL }) => {
  await context.addCookies(['home-now-bar-enabled'].map(key =>
    ({ name: 'ff-' + key, value: 'true', url: baseURL! })));
});

test('the Now Bar follows Activity through playback, gestures, pause and idle', async ({ page, context, baseURL }) => {
  await context.addCookies(['home-activity-enabled', 'home-wallpaper-enabled', 'sesl-redesign-enabled'].map(key =>
    ({ name: 'ff-' + key, value: 'true', url: baseURL! })));
  await page.routeWebSocket(/lanyard/, () => {});
  let state = 'playing';
  await page.route('**/api/home-activity*', route => route.fulfill({
    json: route.request().url().includes('recent') ? null : state === 'idle' ? [] : [
      { type: 2, name: 'Afterglow', details: 'North Harbour', spotifyTrackId: 'abcdefghij123456789012',
        artwork: '/images/footer/discord.png', timestamps: { start: Date.now() - 60000, end: Date.now() + 120000 },
        pausedAtMs: state === 'paused' ? 60000 : undefined },
      { type: 0, name: 'Figma' },
    ],
  }));
  await page.goto('/');
  const card = page.locator('#hero-now-bar button[aria-hidden=false]');
  await expect(card).toContainText('Afterglow', { timeout: 15000 });
  await expect(card).toContainText('North Harbour');
  const wave = card.locator('canvas');
  await expect(wave).toBeVisible();
  await expect.poll(() => wave.evaluate(canvas => {
    const wave = canvas.getBoundingClientRect();
    const bar = canvas.closest('button')!.getBoundingClientRect();
    return Math.abs(wave.x + wave.width / 2 - bar.x - bar.width / 2);
  })).toBeLessThan(1);
  await expect.poll(() => wave.evaluate(canvas =>
    canvas.closest('button')!.getBoundingClientRect().bottom - canvas.getBoundingClientRect().bottom,
  )).toBeCloseTo(1, 2);
  const shadow = await card.evaluate(el => getComputedStyle(el).boxShadow);
  await card.hover();
  await expect(card).toHaveCSS('scale', '1.025');
  await expect(card).not.toHaveCSS('box-shadow', shadow);
  const box = (await card.boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width / 2, box.y - 75, { steps: 9 });
  await page.mouse.up();
  await expect(card).toContainText('Figma');
  await card.click();
  const work = page.getByRole('dialog', { name: 'Figma' });
  await expect(work.getByRole('listitem')).toContainText('Figma');
  await expect(work.getByRole('link')).toHaveCount(0);
  await expect.poll(() => work.evaluate(el => getComputedStyle(el, '::backdrop').backgroundColor)).toBe('rgba(3, 8, 24, 0.34)');
  await page.mouse.click(10, 180);
  await expect(work).toHaveCount(0);
  await card.press('ArrowDown');
  await expect(card).toContainText('Afterglow');
  await card.click();
  const player = page.getByRole('dialog', { name: 'Afterglow' });
  await expect(player).toBeVisible();
  await expect(player.getByRole('link', { name: 'Listen on Spotify' })).toBeVisible();
  await expect(player.getByRole('progressbar')).toBeVisible();
  await expect(player.getByRole('listitem')).toContainText('North Harbour');
  expect((await player.boundingBox())!.height).toBeLessThan(320);
  const pill = page.locator('#hero-now-bar button[aria-expanded=true]');
  await expect.poll(async () => {
    const panel = (await player.boundingBox())!;
    const origin = (await pill.boundingBox())!;
    return Math.abs(panel.y + panel.height - origin.y - origin.height);
  }).toBeLessThan(1);
  const playerWave = player.locator('canvas');
  await expect(playerWave).toHaveCSS('transition-property', 'opacity');
  await page.waitForFunction(() => !document.documentElement.matches(':active-view-transition'));
  // Only the expanded wave should keep painting. The compact one is still
  // mounted so it can participate in the return transition.
  const samples = await page.locator('#hero-now-bar canvas').evaluateAll(async elements => {
    const capture = () => elements.map(canvas => (canvas as HTMLCanvasElement).toDataURL());
    const before = capture();
    for (let i = 0; i < 6; i++) await new Promise(requestAnimationFrame);
    return capture().map((frame, i) => ({ expanded: !!elements[i].closest('dialog'), changed: frame !== before[i] }));
  });
  expect(samples).toEqual([{ expanded: false, changed: false }, { expanded: true, changed: true }]);
  for (const playback of ['paused', 'playing']) {
    state = playback;
    await page.evaluate(() => window.dispatchEvent(new Event('focus')));
    await expect(playerWave).toHaveCSS('opacity', playback === 'paused' ? '0' : '1');
    await expect(player.getByRole('progressbar')).toBeVisible();
  }
  await page.keyboard.press('Escape');
  await expect(player).not.toBeVisible();
  await card.click();
  await expect(player).toBeVisible();
  await expect(player).not.toHaveCSS('box-shadow', 'none');
  await expect(player.getByRole('button')).toHaveCount(0);
  await expect.poll(async () => {
    const row = (await player.getByRole('listitem').boundingBox())!;
    return Math.abs(row.y - (await player.boundingBox())!.y);
  }).toBeLessThan(1);
  await player.getByText('North Harbour').click();
  await expect(player).toBeVisible();
  await page.mouse.click(10, 180);
  await expect(player).toHaveCount(0);
  await expect(card).toBeVisible();
  await card.click();
  await expect(player).toBeVisible();
  await page.waitForFunction(() => !document.documentElement.matches(':active-view-transition'));
  await page.mouse.move(20, 200);
  await page.mouse.wheel(0, 100);
  await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(0);
  await expect(player).toHaveCount(0);
  await expect(card).toBeVisible();
  await page.evaluate(() => window.scrollTo({ top: innerHeight, behavior: 'instant' }));
  await expect(page.locator('.hero-backdrop')).toHaveCSS('opacity', '0');
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
  await expect(page.locator('.hero-backdrop')).toHaveCSS('opacity', '1');
  state = 'paused';
  await page.evaluate(() => window.dispatchEvent(new Event('focus')));
  await expect(wave).toHaveCSS('opacity', '0');
  state = 'playing';
  await page.evaluate(() => window.dispatchEvent(new Event('focus')));
  await expect(wave).toHaveCSS('opacity', '1');
  await expect(card).toContainText('Afterglow');
  state = 'idle';
  await page.evaluate(() => window.dispatchEvent(new Event('focus')));
  const invite = page.getByRole('link', { name: 'Join the TJG Discord server' });
  await expect(invite).toHaveAttribute('href', /^https:\/\/discord\.gg\//);
  await page.getByRole('button', { name: 'Dismiss Discord invitation' }).click();
  await expect(invite).toHaveCount(0);
  await expect(card).toHaveCount(0);
});

test('mobile settings float after scrolling and long media lines move independently', async ({ page, context, baseURL }) => {
  await page.setViewportSize({ width: 539, height: 1038 });
  await context.addCookies(['home-activity-enabled', 'sesl-redesign-enabled'].map(key =>
    ({ name: 'ff-' + key, value: 'true', url: baseURL! })));
  await page.routeWebSocket(/lanyard/, () => {});
  await page.route('**/api/home-activity*', route => route.fulfill({
    json: route.request().url().includes('recent') ? null : [{
      type: 2, name: 'A very long track title that has to scroll', details: 'A very long artist name with collaborators',
      artwork: '/images/footer/discord.png', spotifyTrackId: 'abcdefghij123456789012',
    }],
  }));
  await page.goto('/');
  // The debug action and settings share one floating surface on localhost.
  const gear = page.locator('.top-app-bar-actions > .top-app-bar-action-group:has(.top-app-bar-settings), .top-app-bar-actions > .top-app-bar-settings');
  const bar = page.locator('#hero-now-bar button[aria-hidden=false]');
  await expect(page.locator('.top-app-bar')).toHaveAttribute('data-appbar-phase', 'expanded');
  await expect(gear).toHaveCSS('box-shadow', 'none');
  await expect(bar).toBeVisible({ timeout: 15000 });
  const lines = bar.locator('strong > span, strong + span > span');
  await expect(lines).toHaveCount(2);
  await expect.poll(() => lines.evaluateAll(elements => elements.every(el =>
    el.getAnimations().some(a => a.playState === 'running' && a.effect?.getComputedTiming().iterations === Infinity),
  ))).toBe(true);
  const tabs = page.locator('.mobile-nav-tabs');
  await expect(tabs).toBeVisible();
  await expect.poll(async () => {
    const rect = (await bar.boundingBox())!;
    return Math.round((await tabs.boundingBox())!.y - rect.y - rect.height);
  }).toBe(16);
  await page.evaluate(() => window.scrollTo({ top: 80, behavior: 'instant' }));
  await expect(page.locator('.top-app-bar')).toHaveAttribute('data-appbar-phase', 'floating');
  await expect(gear).not.toHaveCSS('box-shadow', 'none');
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
  await expect(page.locator('.top-app-bar')).toHaveAttribute('data-appbar-phase', 'expanded');
  await expect(gear).toHaveCSS('box-shadow', 'none');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect.poll(() => lines.evaluateAll(elements => elements.every(el => !el.getAnimations().length))).toBe(true);
});

test('Discord sits behind live activity and dismissing it returns to playback', async ({ page, context, baseURL }) => {
  await context.addCookies(['home-activity', 'sesl-redesign'].map(flag => ({
    name: `ff-${flag}-enabled`, value: 'true', url: baseURL!,
  })));
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.routeWebSocket(/lanyard/, () => {});
  await page.route('**/api/home-activity*', route => route.fulfill({
    json: route.request().url().includes('recent') ? null : [{ type: 2, name: 'Afterglow', details: 'North Harbour' }],
  }));
  await page.goto('/');
  const front = page.locator('#hero-now-bar button[aria-hidden=false]');
  await expect(front).toContainText('Afterglow');
  await front.press('ArrowUp');
  const invite = page.getByRole('link', { name: 'Join the TJG Discord server' });
  await expect(invite).toBeFocused();
  await expect(page.locator('#hero-now-bar [role=dialog]')).toHaveCount(0);
  await page.getByRole('button', { name: 'Dismiss Discord invitation' }).click();
  await expect(front).toContainText('Afterglow');
  await expect(page.locator('#hero-now-bar [data-stacked=false]')).toBeVisible();
});

test('About ranks Steam games while the Now Bar owns live cards', async ({ page, context, baseURL }) => {
  await context.addCookies(['home-activity', 'sesl-redesign'].map(flag => ({
    name: `ff-${flag}-enabled`, value: 'true', url: baseURL!,
  })));
  await page.routeWebSocket(/lanyard/, socket => {
    socket.onMessage(message => {
      const id = JSON.parse(String(message)).d?.subscribe_to_ids?.[0];
      if (id) socket.send(JSON.stringify({ op: 0, t: 'INIT_STATE', d: {
        [id]: { discord_user: { id, username: 'Test profile' }, discord_status: 'online', activities: [] },
      } }));
    });
    socket.send(JSON.stringify({ op: 1, d: { heartbeat_interval: 30000 } }));
  });
  let playing = false;
  await page.route('**/api/home-activity*', route => route.fulfill({
    json: route.request().url().includes('recent=games') ? {
      recent: [{ name: 'Portal', steamAppId: 400, playtime: '12h' }, { name: 'Portal 2', steamAppId: 620 }],
      mostPlayed: [{ name: 'Half-Life', steamAppId: 70, playtime: '3h' }],
    }
      : playing ? [{ type: 0, name: 'Portal', steamAppId: 400, platform: 'Steam' }]
      : [{ type: 2, name: 'Afterglow', details: 'North Harbour' }],
  }));
  await page.goto('/');
  const about = page.locator('#about');
  const front = page.locator('#hero-now-bar button[aria-hidden=false]');
  await expect(front).toContainText('Afterglow');
  await expect(about.getByRole('button', { name: /^UK,/ })).toBeVisible();
  await expect(about.getByLabel('Discord status')).toHaveCount(0);
  const games = about.getByLabel('My games');
  await expect(games.getByText('12h total playtime')).toBeVisible();
  const recent = games.getByRole('tab', { name: 'Recently played' });
  await recent.press('ArrowRight');
  await expect(games.getByRole('tab', { name: 'Most played' })).toHaveAttribute('aria-selected', 'true');
  await expect(games.getByText('3h in the last 2 weeks')).toBeVisible();
  await expect(games.getByRole('link')).toHaveAttribute('href', 'https://store.steampowered.com/app/70/');
  await recent.click();
  await expect(about).not.toContainText('Afterglow');
  await expect(about.getByLabel('Discord activity')).toHaveCount(0);
  playing = true;
  await page.evaluate(() => window.dispatchEvent(new Event('focus')));
  await expect(front).toContainText('Portal');
  await expect(games.getByText('Portal', { exact: true })).toHaveCount(0);
  await expect(games.getByText('Portal 2')).toBeVisible();
});

test('the stack promotes three visible slots and brings in the next queued activity', async ({ page, context, baseURL }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await context.addCookies([{ name: 'ff-home-activity-enabled', value: 'true', url: baseURL! }]);
  await page.addInitScript(() => localStorage.setItem('discordPopupDismissed', '1'));
  await page.routeWebSocket(/lanyard/, () => {});
  await page.route('**/api/home-activity*', route => route.fulfill({
    json: route.request().url().includes('recent') ? null : ['First', 'Second', 'Third', 'Fourth'].map(name => ({ type: 1, name })),
  }));
  await page.goto('/');
  const cards = page.locator('#hero-now-bar [data-rear]');
  await expect(cards).toHaveCount(3);
  const origin = (await cards.first().boundingBox())!;
  const geometry = () => cards.evaluateAll(items => items.map(item => {
    const matrix = new DOMMatrix(getComputedStyle(item).transform);
    return [matrix.m11, Math.round(matrix.m42 * 10) / 10];
  }));
  const rest = [[1, 0], [.92, 8], [.8, 17]];
  await expect.poll(geometry).toEqual(rest);
  const drag = async (dy: number) => {
    await page.mouse.move(origin.x + 80, origin.y + 32);
    await page.mouse.down();
    await page.mouse.move(origin.x + 80, origin.y + 32 + dy, { steps: 10 });
  };
  await drag(12);
  await page.mouse.up();
  await expect.poll(geometry).toEqual(rest);
  await expect(cards.first()).toContainText('First');
  await drag(-100);
  await expect.poll(geometry).toEqual([[1, -80], [.92, -2], [.8, 12]]);
  await page.mouse.up();
  await expect(cards).toHaveText([/Second/, /Third/, /Fourth/]);
  await expect.poll(geometry).toEqual(rest);
  await drag(100);
  // Same lifted geometry as the forward gesture, in the rotated DOM order.
  await expect.poll(geometry).toEqual([[.92, -2], [.8, 12], [.8, 17], [1, -80]]);
  await expect(cards.nth(3)).toContainText('First');
  await expect(cards.nth(1)).toHaveCSS('opacity', '1');
  await expect(cards.nth(1).locator('button')).toHaveCSS('backdrop-filter', /blur/);
  await page.mouse.up();
  await expect(cards).toHaveText([/First/, /Second/, /Third/]);
  await drag(70);
  await page.mouse.up();
  await expect(cards).toHaveText([/Fourth/, /First/, /Second/]);
  await expect.poll(geometry).toEqual(rest);
  // A short viewport should allow a small vertical swipe in either direction.
  await page.setViewportSize({ width: 884, height: 600 });
  const touch = await context.newCDPSession(page);
  await touch.send('Emulation.setTouchEmulationEnabled', { enabled: true });
  const stack = page.locator('#hero-now-bar [data-stacked=true]');
  await expect(stack).toBeInViewport({ ratio: 1 });
  await stack.click({ trial: true });
  const swipe = async (dy: number, hold = 120) => {
    const box = (await stack.boundingBox())!;
    const x = box.x + box.width / 2;
    const y = box.y + box.height / 2;
    await touch.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
    await touch.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y: y + dy }] });
    if (hold) await page.waitForTimeout(hold);
    await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  };
  await swipe(-20);
  await expect(cards).toHaveText([/First/, /Second/, /Third/]);
  await swipe(20);
  await expect(cards).toHaveText([/Fourth/, /First/, /Second/]);
  // Start each flick before the previous spring has settled.
  for (let i = 0; i < 3; i++) {
    await swipe(-42, 0);
    await page.waitForTimeout(90);
  }
  await expect(cards).toHaveText([/Third/, /Fourth/, /First/]);
  await expect.poll(geometry).toEqual(rest);
  await expect(page.locator('#hero-now-bar [role=dialog]')).toHaveCount(0);
});

test('Steam reserves the logo space on first open and returns to the same pill', async ({ page, context, baseURL }) => {
  await context.addCookies([{ name: 'ff-home-activity-enabled', value: 'true', url: baseURL! }]);
  await page.routeWebSocket(/lanyard/, () => {});
  const logo = Promise.withResolvers<void>();
  await page.route('**/sample-game-logo.png', async route => {
    await logo.promise;
    await route.fulfill({ path: 'public/images/footer/discord.png', contentType: 'image/png' });
  });
  await page.route('**/api/home-activity*', route => route.fulfill({
    json: route.request().url().includes('recent') ? null : [{
      type: 0, name: 'Sample game', platform: 'Steam', steamAppId: 400,
      timestamps: { start: Date.now() - 45000 }, achievements: { earned: 2, total: 10 },
      gameArt: { hero: '/images/footer/discord.png', logo: '/sample-game-logo.png' },
    }],
  }));
  await page.goto('/');
  const pill = page.locator('#hero-now-bar button[aria-expanded=false][aria-hidden=false]');
  const panel = page.getByRole('dialog', { name: 'Sample game' });
  await expect(pill.locator('strong')).toHaveText('Sample game');
  await expect(pill.locator('strong + span')).toHaveText(/^Playing for \d+:\d{2}$/);
  await expect(pill.getByRole('img', { name: 'Steam' })).toBeVisible();
  await pill.click();
  await expect(panel.getByText('Sample game')).toBeVisible();
  const before = (await panel.boundingBox())!;
  logo.resolve();
  await expect(panel.getByRole('img', { name: 'Sample game' })).toBeVisible();
  expect(Math.abs(before.height - (await panel.boundingBox())!.height)).toBeLessThan(1);
  await page.keyboard.press('Escape');
  await expect(pill).toBeFocused();
  await pill.click();
  await expect(panel.getByRole('img', { name: 'Sample game' })).toBeVisible();
});
