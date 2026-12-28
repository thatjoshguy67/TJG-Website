import { GET } from '../app/api/game-artwork/route';
import { homeActivityEnabled } from '../flags';

const mockCookie = jest.fn();
jest.mock('next/headers', () => ({ cookies: async () => ({ get: mockCookie }) }));
jest.mock('../flags', () => ({ homeActivityEnabled: jest.fn(), homeNowBarEnabled: jest.fn() }));

const request = (query: string) => GET(new Request('http://localhost/api/game-artwork?' + query));

beforeEach(() => {
  jest.mocked(homeActivityEnabled).mockResolvedValue(true);
  jest.spyOn(global, 'fetch');
});

afterEach(() => jest.restoreAllMocks());

test('local On and Off take precedence over the cloud setting', async () => {
  jest.mocked(homeActivityEnabled).mockResolvedValue(false);
  mockCookie.mockReturnValueOnce({ value: 'true' });
  expect((await request('title=Game&grid&steamId=invalid')).status).toBe(400);
  expect(mockCookie).toHaveBeenCalledWith('ff-home-activity-enabled');

  jest.mocked(homeActivityEnabled).mockResolvedValue(true);
  mockCookie.mockReturnValueOnce({ value: 'false' });
  expect((await request('title=Game&grid&steamId=invalid')).status).toBe(404);
});

test('flag and input validation run before catalogue access', async () => {
  expect((await request('title=Game&grid&steamId=invalid')).status).toBe(400);
  jest.mocked(homeActivityEnabled).mockResolvedValue(false);
  expect((await request('title=Game')).status).toBe(404);
  expect(fetch).not.toHaveBeenCalled();
});

test('matches the exact Xbox game and Steam app independently of editions', async () => {
  const Images = [{ ImagePurpose: 'SuperHeroArt', Uri: '//store-images.s-microsoft.com/image/game' }];
  jest.mocked(fetch).mockResolvedValueOnce(Response.json({
    Products: [{ LocalizedProperties: [{ ProductTitle: 'Game®', Images }] }],
  })).mockResolvedValueOnce(Response.json({ items: [
    { type: 'app', name: 'Game 2', id: 10 }, { type: 'app', name: 'Game', id: 11 },
  ] }));
  expect(await (await request('title=game')).json()).toEqual({
    hero: 'https://store-images.s-microsoft.com/image/game?w=1080', steamId: 11,
  });
});

test('Grid fallback filters unsafe images and tolerates a missing logo', async () => {
  jest.replaceProperty(process, 'env', { ...process.env, STEAMGRIDDB_API_KEY: 'test' });
  const hero = 'https://cdn2.steamgriddb.com/hero/game.png';
  jest.mocked(fetch).mockResolvedValueOnce(Response.json({ data: [
    { nsfw: true, url: hero + 'bad' }, { url: 'https://example.org/other' }, { url: hero },
  ] })).mockRejectedValueOnce(new Error('Unavailable'));
  expect(await (await request('title=game&grid&steamId=11')).json()).toEqual({ hero });

});

test('prefers a light logo for darkened game artwork', async () => {
  jest.replaceProperty(process, 'env', { ...process.env, STEAMGRIDDB_API_KEY: 'test' });
  const logo = 'https://cdn2.steamgriddb.com/logo/white.png';
  jest.mocked(fetch).mockResolvedValueOnce(Response.json({ data: [] }))
    .mockResolvedValueOnce(Response.json({ data: [
      { style: 'black', url: logo + 'black' }, { style: 'white', url: logo },
    ] }));
  expect(await (await request('title=game&grid&steamId=11')).json()).toEqual({ logo });
});

test('unlabelled games can use a unique Steam artwork match without an Xbox lookup', async () => {
  jest.mocked(fetch).mockResolvedValueOnce(Response.json({ items: [
    { type: 'app', name: 'Clustertruck®', id: 397950 },
    { type: 'app', name: 'Clustertruck 2', id: 2 },
  ] }));
  expect(await (await request('title=Clustertruck&steam=1')).json()).toEqual({ steamId: 397950 });
  expect(fetch).toHaveBeenCalledTimes(1);
  expect(fetch).toHaveBeenCalledWith(expect.stringContaining('store.steampowered.com'), expect.anything());
});

test('ambiguous game titles do not select arbitrary Steam artwork', async () => {
  jest.mocked(fetch).mockResolvedValueOnce(Response.json({ items: [
    { type: 'app', name: 'Game', id: 1 }, { type: 'app', name: 'Game', id: 2 },
  ] }));
  expect(await (await request('title=Game&steam=1')).json()).toEqual({});
});
