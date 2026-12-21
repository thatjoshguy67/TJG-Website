jest.mock('next/headers', () => ({ cookies: async () => new Map() }));
jest.mock('@flags-sdk/vercel', () => ({ vercelAdapter: () => ({}) }));
jest.mock('flags/next', () => ({ flag: (definition: object) => definition }));

const url = 'https://example.com/fonts/one-ui-sans-flex.woff2';

beforeEach(() => {
  jest.replaceProperty(process, 'env', {
    ...process.env, VERCEL_ENV: 'preview', FLAGS: '',
  });
});

afterEach(() => {
  jest.restoreAllMocks();
  jest.resetModules();
});

test.each([
  ['development', true],
  ['preview', true],
  ['production', false],
] as const)('Flex default in %s without Vercel access', async (environment, expected) => {
  process.env.VERCEL_ENV = environment;
  const { getOneUiSansFlexEnabled, getOneUiSansFlexEffectsEnabled } = await import('../lib/getOneUiSansFlexFlag');
  expect(await getOneUiSansFlexEnabled()).toBe(expected);
  expect(await getOneUiSansFlexEffectsEnabled()).toBe(expected);
});

test.each([['', 'VF'], ['?subset=latin', 'Latin']])('pins the public %s font to a cached commit', async (query, face) => {
  const { GET } = await import('../app/fonts/one-ui-sans-flex.woff2/route');
  const sha = 'a'.repeat(40);
  const github = jest.spyOn(global, 'fetch').mockResolvedValue(new Response(sha));
  const result = await GET(new Request(url + query));
  expect(result.status).toBe(307);
  expect(result.headers.get('Location')).toBe(`https://cdn.jsdelivr.net/gh/thatjoshguy67/OneUISansFlex@${sha}/fonts/OneUISansFlex-${face}.woff2`);
  expect(result.headers.get('Cache-Control')).toBe('private, no-cache');
  expect(new Headers(github.mock.calls[0][1]?.headers).has('Authorization')).toBe(false);
  expect(github.mock.calls[0][1]?.next?.revalidate).toBe(60);
});

test('does not contact GitHub with Flex disabled', async () => {
  process.env.VERCEL_ENV = 'production';
  const github = jest.spyOn(global, 'fetch');
  const { GET } = await import('../app/fonts/one-ui-sans-flex.woff2/route');
  expect((await GET(new Request(url))).status).toBe(404);
  expect(github).not.toHaveBeenCalled();
});

test('invalid revisions and upstream failures use the public branch', async () => {
  const { GET } = await import('../app/fonts/one-ui-sans-flex.woff2/route');
  jest.spyOn(global, 'fetch').mockResolvedValueOnce(new Response('wrong')).mockRejectedValueOnce(new Error());
  for (let i = 0; i < 2; i++) {
    const result = await GET(new Request(url));
    expect(result.headers.get('Location')).toBe('https://raw.githubusercontent.com/thatjoshguy67/OneUISansFlex/main/fonts/OneUISansFlex-VF.woff2');
  }
});

test('preloads exactly the first face used by CSS and never mixes font revisions', async () => {
  const { flexFaces } = await import('../lib/flexFonts');
  const { revision, western, extended } = await import('../lib/flex-subsets.json');
  const current = flexFaces(revision);
  expect(current.preload).toBe(western.url);
  expect(current.css).toContain(western.url);
  expect(current.css).toContain(extended.url);
  const future = flexFaces('b'.repeat(40));
  expect(future.preload).toContain('@' + 'b'.repeat(40));
  expect(future.css).toContain(future.preload);
  expect(future.css).not.toContain(western.url);
  expect(future.css).not.toContain(extended.url);
});
