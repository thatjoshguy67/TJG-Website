jest.mock('next/headers', () => ({ cookies: async () => new Map() }));
jest.mock('@flags-sdk/vercel', () => ({ vercelAdapter: () => ({}) }));
jest.mock('flags/next', () => ({ flag: (definition: object) => definition }));

afterEach(() => {
  jest.restoreAllMocks();
  jest.resetModules();
});

test.each([
  ['development', true],
  ['preview', true],
  ['production', false],
] as const)('compact navigation defaults to %s rollout without Vercel access', async (environment, expected) => {
  jest.replaceProperty(process, 'env', { ...process.env, VERCEL_ENV: environment, FLAGS: '' });
  const { getCompactMobileNavEnabled } = await import('../lib/getCompactMobileNavFlag');
  expect(await getCompactMobileNavEnabled()).toBe(expected);
});
