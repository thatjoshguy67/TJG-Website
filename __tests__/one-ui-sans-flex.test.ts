jest.mock('next/headers', () => ({ cookies: async () => new Map() }));
jest.mock('@flags-sdk/vercel', () => ({ vercelAdapter: () => ({}) }));
jest.mock('flags/next', () => ({ flag: (definition: object) => definition }));

const etag = '"0123456789abcdef0123456789abcdef01234567"';
const url = 'https://example.com/fonts/one-ui-sans-flex.woff2';

beforeEach(() => {
  jest.replaceProperty(process, 'env', {
    ...process.env, VERCEL_ENV: 'preview', FLAGS: '', ONE_UI_SANS_FLEX_TOKEN: 'test-token',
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

test('revalidates the previous blob against main and streams the updated WOFF2', async () => {
  const { GET } = await import('../app/fonts/one-ui-sans-flex.woff2/route');
  const request = new Request(url, { headers: { 'If-None-Match': etag } });
  const updated = '"aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa"';
  const github = jest.spyOn(global, 'fetch')
    .mockResolvedValueOnce(new Response(null, { status: 304, headers: { ETag: etag } }))
    .mockResolvedValueOnce(new Response('wOF2', { headers: { ETag: updated, 'X-Private': 'private' } }));

  const unchanged = await GET(request);
  expect(unchanged.status).toBe(304);
  expect(unchanged.headers.get('Cache-Control')).toBe('private, no-cache');
  expect(unchanged.headers.get('ETag')).toBe(etag);
  const result = await GET(request);
  expect(github).toHaveBeenCalledTimes(2);
  const [source, options] = github.mock.calls[1];
  expect(source).toBe('https://api.github.com/repos/thatjoshguy67/OneUISansFlex/contents/fonts/OneUISansFlex-VF.woff2?ref=main');
  expect(options?.cache).toBe('no-store');
  const headers = new Headers(options?.headers);
  expect(headers.get('If-None-Match')).toBe(etag);
  expect(headers.get('Authorization')).toBe('Bearer test-token');
  expect(result.headers.get('X-Private')).toBeNull();
  expect(result.headers.get('Cache-Control')).toBe('private, no-cache');
  expect(result.headers.get('Content-Type')).toBe('font/woff2');
  expect(result.headers.get('ETag')).toBe(updated);
  expect(await result.text()).toBe('wOF2');
});

test('does not query GitHub with the flag off or a missing credential', async () => {
  const github = jest.spyOn(global, 'fetch').mockRejectedValue(new Error());
  process.env.VERCEL_ENV = 'production';
  const { GET } = await import('../app/fonts/one-ui-sans-flex.woff2/route');
  expect((await GET(new Request(url))).status).toBe(404);
  jest.resetModules();
  process.env.VERCEL_ENV = 'development';
  delete process.env.ONE_UI_SANS_FLEX_TOKEN;
  const dev = await import('../app/fonts/one-ui-sans-flex.woff2/route');
  expect((await dev.GET(new Request(url))).status).toBe(404);
  expect(github).not.toHaveBeenCalled();
});

test('keeps GitHub failures out of the font cache and response body', async () => {
  const { GET } = await import('../app/fonts/one-ui-sans-flex.woff2/route');
  jest.spyOn(global, 'fetch')
    .mockResolvedValueOnce(new Response('private error', { status: 403 }))
    .mockRejectedValueOnce(new Error('timeout'));
  for (let i = 0; i < 2; i++) {
    const result = await GET(new Request(url));
    expect(result.status).toBe(502);
    expect(result.headers.get('Cache-Control')).toBe('no-store');
    expect(await result.text()).toBe('');
  }
});
