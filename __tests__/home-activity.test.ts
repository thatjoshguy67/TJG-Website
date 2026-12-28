import { parseRecentGame, parseSteamRankings, recentStats } from '../lib/steam-activity';
import { artworkPalette } from '../lib/artwork-palette';
import { activityLabel, matchSteamGame, mediaTiming, mergeGameActivities, partyLabel, publicActivity } from '../lib/home-activity';
import { GET } from '../app/api/home-activity/route';
import { homeActivityEnabled, homeNowBarEnabled } from '../flags';

const mockCookie = jest.fn();
jest.mock('next/headers', () => ({ cookies: async () => ({ get: mockCookie }) }));
jest.mock('../flags', () => ({ homeActivityEnabled: jest.fn(), homeNowBarEnabled: jest.fn() }));
jest.mock('../lib/spotify-access', () => ({ spotifyAccessToken: async () => 'test' }));

const game = '<gameName><![CDATA[Portal & Friends]]></gameName><gameLink>https://steamcommunity.com/app/400</gameLink>';
const profile = `<profile><steamID64>76561199802964008</steamID64><privacyState>public</privacyState>
  <onlineState>in-game</onlineState><inGameInfo>${game}</inGameInfo></profile>`;
const playback = {
  is_playing: true, device: { is_active: true, is_private_session: false, name: 'hidden' }, progress_ms: 3000,
  item: { type: 'track', id: 'test', name: 'Track', duration_ms: 90000, artists: [{ name: 'Artist' }] },
};

// Advance past the server snapshot between cases.
let now = Date.now();
beforeEach(() => {
  now += 60_000;
  jest.useFakeTimers({ now });
  jest.mocked(homeActivityEnabled).mockResolvedValue(true);
  jest.spyOn(global, 'fetch');
});
afterEach(() => {
  jest.restoreAllMocks();
  jest.useRealTimers();
});

function mockProviders(song: unknown, xml: string) {
  jest.mocked(fetch).mockImplementation(async url =>
    String(url).startsWith('https://api.spotify.com/') ? Response.json(song ?? {}) : new Response(xml));
}

test('local On and Off take precedence over the cloud setting', async () => {
  mockProviders(null, '');
  jest.mocked(homeActivityEnabled).mockResolvedValue(false);
  mockCookie.mockReturnValueOnce({ value: 'true' });
  expect((await GET()).status).toBe(200);
  expect(mockCookie).toHaveBeenCalledWith('ff-home-activity-enabled');

  jest.mocked(homeActivityEnabled).mockResolvedValue(true);
  mockCookie.mockReturnValueOnce({ value: 'false' });
  expect((await GET()).status).toBe(404);
});

test('the Now Bar alone can fetch live activity but not the games list', async () => {
  jest.mocked(homeActivityEnabled).mockResolvedValue(false);
  jest.mocked(homeNowBarEnabled).mockResolvedValueOnce(true);
  mockProviders(null, '');
  expect((await GET()).status).toBe(200);
  expect((await GET(new Request('http://localhost/api/home-activity?recent=games'))).status).toBe(404);
});

test('disabled flag blocks provider requests', async () => {
  jest.mocked(homeActivityEnabled).mockResolvedValue(false);
  expect((await GET()).status).toBe(404);
  expect(fetch).not.toHaveBeenCalled();
});

test('only display fields are returned, and simultaneous requests share playback', async () => {
  mockProviders(playback, profile);
  const [response] = await Promise.all([GET(), GET()]);
  expect(await response.json()).toEqual([{
    type: 2, name: 'Track', details: 'Artist', spotifyTrackId: 'test',
    timestamps: { start: Date.now() - 3000, end: Date.now() + 87000 },
  }, { type: 0, name: 'Portal & Friends', platform: 'Steam', steamAppId: 400 }]);
  expect(fetch).toHaveBeenCalledTimes(3);
});

test.each([
  ['inactive device', { ...playback, is_playing: false, device: { is_active: false, is_private_session: false } }, profile, true],
  ['private', { ...playback, device: { is_private_session: true } }, profile, true],
  ['offline', null, profile.replace('in-game', 'offline'), false],
  ['history only', null, profile.replaceAll('inGameInfo', 'mostPlayedGames'), false],
  ['private profile', null, profile.replace('public', 'private'), false],
] as const)('%s', async (_, song, xml, active) => {
  mockProviders(song, xml);
  expect(await (await GET()).json()).toEqual(active
    ? [{ type: 0, name: 'Portal & Friends', platform: 'Steam', steamAppId: 400 }]
    : []);
});

test.each([0, 3000, 89999])('keeps paused position %i until the player session ends', async progress_ms => {
  mockProviders({ ...playback, is_playing: false, progress_ms }, profile);
  const steamOnly = await GET(new Request('http://localhost/api/home-activity?steamOnly=1'));
  expect(await steamOnly.json()).toHaveLength(1);
  expect(fetch).toHaveBeenCalledTimes(2);
  const [track] = await (await GET()).json();
  expect(track.pausedAtMs).toBe(progress_ms);
  jest.advanceTimersByTime(15000);
  jest.mocked(fetch).mockImplementation(async url => String(url).includes('spotify.com')
    ? new Response(null, { status: 204 }) : new Response(profile));
  expect(await (await GET()).json()).toEqual([expect.objectContaining({ steamAppId: 400 })]);
});

test.each([
  ["Josh’s Galaxy Z Fold8", 'Smartphone', 'Galaxy Z Fold8'],
  ['Galaxy Buds 4 Pro', 'Speaker', 'Galaxy Buds4 Pro'],
  ['MacBook Pro', 'Computer', 'MacBook Pro'],
  ['PS5', 'GameConsole', 'XBOX'],
  ['Living room', 'CastVideo', '55" Neo QLED'],
  ['55" Neo QLED', 'CastVideo', '55" Neo QLED'],
  ['34" Odyssey OLED G8', 'TV', '34" Odyssey OLED G8'],
  ['Another room', 'CastVideo', 'TV'],
  ['Bedroom Apple TV', 'TV', 'Apple TV'],
  ['iPhone', 'Smartphone', 'iPhone 15 Pro'],
  ["Josh’s iPhone", 'Smartphone', 'iPhone 15 Pro'],
  ["Josh’s iPhone 16 Pro Max (2)", 'Smartphone', 'iPhone 16 Pro Max'],
  ['iPhone 16e', 'Smartphone', 'iPhone 16e'],
  ['iPad Air – personal', 'Tablet', 'iPad Air'],
  ['Josh’s Galaxy Watch9 (1234)', 'Smartwatch', 'Galaxy Watch9'],
  ['Galaxy Watch6 Classic', 'Smartwatch', 'Galaxy Watch6 Classic'],
  ['Galaxy Watch Ultra', 'Smartwatch', 'Galaxy Watch Ultra'],
  ['Personal device', 'Smartwatch', 'Watch'],
  ['Personal device', 'Smartphone', 'Phone'],
  ['Personal device', 'Unknown', undefined],
])('returns a safe device label for %s during Discord playback', async (name, type, label) => {
  mockProviders({ ...playback, device: { ...playback.device, name, type, id: 'private-id' } }, profile);
  const [track] = await (await GET(new Request('http://localhost/api/home-activity?discord=1'))).json();
  expect(track.device).toBe(label);
  expect(JSON.stringify(track)).not.toContain('private-id');
});

test.each(['', '?discord=1'])('refreshes the device mid-track without refetching Steam (%s)', async query => {
  const request = new Request('http://localhost/api/home-activity' + query);
  const device = { ...playback.device, name: 'Galaxy Z Fold8' };
  mockProviders({ ...playback, device }, profile);
  expect((await (await GET(request)).json())[0].device).toBe('Galaxy Z Fold8');
  jest.mocked(fetch).mockClear();
  jest.advanceTimersByTime(5000);
  mockProviders({ ...playback, device: { ...device, name: 'MacBook Pro' } }, profile);
  expect((await (await GET(request)).json())[0]).toMatchObject({ spotifyTrackId: 'test', device: 'MacBook Pro' });
  expect(fetch).toHaveBeenCalledTimes(1);
  expect(fetch).toHaveBeenCalledWith('https://api.spotify.com/v1/me/player', expect.anything());
});

test('offline Steam history enriches a matching active Discord game without replacing its timer', async () => {
  const row = '<div class="recent_game"><div class="game_name"><a href="https://steamcommunity.com/app/397950">Clustertruck</a></div><div class="game_info_details">2 hrs on record</div></div>';
  jest.mocked(fetch).mockResolvedValueOnce(new Response(row));
  const recent = await (await GET(new Request('http://localhost/api/home-activity?recent=match'))).json();
  expect(fetch).toHaveBeenCalledTimes(1);
  const rpc = { type: 0, name: 'Clustertruck®', timestamps: { start: 100 } };
  expect(matchSteamGame(rpc, recent)).toEqual({ ...rpc, platform: 'Steam', steamAppId: 397950, playtime: '2h' });
  for (const other of [{ ...rpc, platform: 'Xbox' as const }, { ...rpc, type: 2 }, { ...rpc, name: 'Clustertruck 2' }]) {
    expect(matchSteamGame(other, recent)).toBe(other);
  }
  expect(matchSteamGame(rpc, null)).toBe(rpc);
});

describe('game activity sources', () => {
  const xbox = { type: 0, name: 'Halo® Infinite', platform: 'Xbox', timestamps: { start: 100 } } as const;
  const steam = { type: 0, name: 'HALO Infinite', platform: 'Steam', steamAppId: 1240440 } as const;

  test('Steam wins for the same title in either order and retains the session timer', () => {
    for (const pair of [[steam, xbox], [xbox, steam]]) {
      expect(mergeGameActivities(pair)).toEqual([{ ...steam, timestamps: xbox.timestamps }]);
    }
  });

  test('a store mapping alone does not override Xbox', () => {
    const rpc = { type: 0, name: steam.name, steamAppId: steam.steamAppId };
    expect(mergeGameActivities([rpc, xbox])).toEqual([xbox]);
    expect(mergeGameActivities([xbox, rpc])).toEqual([xbox]);
  });

  test('keeps distinct titles, sequels and non-game activity', () => {
    const items = [xbox, { ...steam, name: 'Halo Infinite 2' }, { type: 2, name: xbox.name }];
    expect(mergeGameActivities(items)).toEqual(items);
  });
});

test('Steam stats belong to the active app and keep zero achievements', () => {
  const html = '<div class="recent_game"><a href="https://steamcommunity.com/app/400">Game</a>' +
    '<div class="game_info_details">1,024.5 hrs on record<br>last played today</div>' +
    '<span class="game_info_achievement_summary"><a>0 / 24 Achievements</a></span></div>';
  expect(recentStats(html, 400)).toEqual({ playtime: '1,024.5h', achievements: { earned: 0, total: 24 } });
  expect(recentStats(html, 40)).toEqual({});
});

test('neutral artwork stays neutral and muted tints remain subtle', () => {
  const sample = (r: number, g: number, b: number) => artworkPalette(new Uint8ClampedArray([r, g, b, 255]));
  expect(sample(88, 88, 88).saturation).toBe(0);
  expect(sample(78, 68, 61).saturation).toBeLessThan(25);
  expect(sample(78, 68, 61).saturation).toBeGreaterThan(0);
  expect(sample(240, 20, 20)).toEqual({ hue: 0, saturation: 92 });
});

test.each([
  [0, 'Visual Studio Code', 'Working in'],
  [0, 'FIGMA', 'Working in'],
  [0, 'Orbit Racer', 'Playing'],
  [1, 'Twitch', 'Streaming'],
  [2, 'Music', 'Listening to'],
  [3, 'Plex', 'Watching'],
  [5, 'Tournament', 'Competing in'],
  [99, 'Mystery App', 'Using'],
] as const)('labels Discord type %i for %s as %s', (type, name, expected) => {
  expect(activityLabel({ type, name })).toBe(expected);
});

test.each([2, 3])('timed media type %i clamps progress and preserves pauses', type => {
  const media = { type, name: 'Media', timestamps: { start: 1000, end: 5000 } };
  expect(mediaTiming(media, 2500)).toEqual({ elapsed: 1500, total: 4000, paused: false });
  expect(mediaTiming(media, 0)?.elapsed).toBe(0);
  expect(mediaTiming(media, 7000)?.elapsed).toBe(4000);
  expect(mediaTiming({ ...media, pausedAtMs: 0 }, 3000)?.elapsed).toBe(0);
  expect(mediaTiming({ ...media, timestamps: { start: 1000 } }, 3000)).toBeUndefined();
  expect(mediaTiming({ ...media, timestamps: { start: 5000, end: 4000 } }, 3000)).toBeUndefined();
  expect(mediaTiming({ ...media, type: 0 }, 3000)).toBeUndefined();
});

test('private editor text and file paths stay out of display fields', () => {
  const editor = publicActivity({ type: 0, name: 'Zed', details: 'Client name', state: 'editing',
    artworkTitle: 'secret', secondaryTitle: 'workspace', secondaryArtwork: 'language.png' });
  expect(editor.details).toBeUndefined();
  expect(editor.state).toBeUndefined();
  expect(editor.artworkTitle).toBeUndefined();
  expect(editor.secondaryTitle).toBeUndefined();
  expect(editor.secondaryArtwork).toBe('language.png');
  const unknown = publicActivity({ type: 99, name: 'App', details: 'Editing secret.ts', state: '/Users/example/file' });
  expect(unknown.details).toBeUndefined();
  expect(unknown.state).toBeUndefined();
  expect(publicActivity({ type: 3, name: 'Plex', details: 'Episode 1' }).details).toBe('Episode 1');
});

test('party size requires valid current and maximum player counts', () => {
  expect(partyLabel([2, 4])).toBe('2 / 4 players');
  expect(partyLabel([2, 1])).toBeUndefined();
  expect(partyLabel([0, 3])).toBeUndefined();
  expect(partyLabel([1, 1])).toBeUndefined();
});

test('recent game reads the first public entry without treating history as live', () => {
  const entry = '<div class="recent_game"><div class="game_name"><a href="https://steamcommunity.com/app/400">Portal</a></div></div>';
  expect(parseRecentGame(entry + entry.replace('400', '999'))).toEqual({ name: 'Portal', steamAppId: 400 });
  expect(parseRecentGame(entry.replace('steamcommunity.com', 'example.org'))).toBeNull();
  expect(parseRecentGame('private')).toBeNull();
});

test('recent game prefers the Steam desktop icon and falls back to the community icon or title', async () => {
  const row = '<div class="recent_game"><div class="game_name"><a href="https://steamcommunity.com/app/400">Portal</a></div></div>';
  const hash = 'a'.repeat(40);
  const desktop = Response.json({ data: { 400: { common: { clienticon: hash } } } });
  const community = () => Response.json({ response: { store_items: [{ assets: { community_icon: hash } }] } });
  jest.mocked(fetch)
    .mockResolvedValueOnce(new Response(row)).mockResolvedValueOnce(desktop).mockResolvedValueOnce(community())
    .mockResolvedValueOnce(new Response(row)).mockRejectedValueOnce(new Error('Unavailable')).mockResolvedValueOnce(community())
    .mockResolvedValueOnce(new Response(row)).mockRejectedValue(new Error('Unavailable'));
  const request = new Request('http://localhost/api/home-activity?recent=1');
  expect(await (await GET(request)).json()).toMatchObject({
    icon: expect.stringContaining('/400/' + hash + '.ico'),
    fallbackIcon: expect.stringContaining('/400/' + hash + '.jpg'),
  });
  expect((await (await GET(request)).json()).icon).toContain('/400/' + hash + '.jpg');
  expect(await (await GET(request)).json()).toEqual({ name: 'Portal', steamAppId: 400 });
});

test('Steam rankings distinguish record hours from fortnight hours and ignore private XML', () => {
  const html = '<div class="recent_game"><div class="game_name"><a href="https://steamcommunity.com/app/400">Portal</a></div><div class="game_info_details">12 hrs on record</div></div>';
  const xml = profile.replace('</profile>', `<mostPlayedGames><mostPlayedGame>${game}
    <hoursPlayed>1.5</hoursPlayed><hoursOnRecord>12</hoursOnRecord><gameIcon>https://invalid.example/game.jpg</gameIcon>
    </mostPlayedGame></mostPlayedGames></profile>`);
  expect(parseSteamRankings(html, xml)).toEqual({
    recent: [{ name: 'Portal', steamAppId: 400, playtime: '12h' }],
    mostPlayed: [{ name: 'Portal & Friends', steamAppId: 400, playtime: '1.5h' }],
  });
  expect(parseSteamRankings('', xml.replace('public', 'private'))).toEqual({ recent: [], mostPlayed: [] });
});
