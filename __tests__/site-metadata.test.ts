import { headers, cookies } from 'next/headers';
import { GET as robots } from '../app/robots.txt/route';
import sitemap from '../app/sitemap';
import { routeMetadata } from '../lib/routeMetadata';
import { fetchPublicSitemapPosts } from '../lib/blog';

jest.mock('next/headers', () => ({ headers: jest.fn(), cookies: jest.fn() }));
jest.mock('../lib/blog', () => ({ fetchPublicSitemapPosts: jest.fn() }));
const originalEnv = process.env;
beforeEach(() => {
  process.env = { ...originalEnv, NODE_ENV: 'production' };
  delete process.env.VERCEL_ENV;
  (cookies as jest.Mock).mockResolvedValue({ get: () => ({ value: 'college' }) });
  (fetchPublicSitemapPosts as jest.Mock).mockClear().mockResolvedValue([{ slug: 'example', date: '2026-09-06' }]);
});
afterEach(() => { process.env = originalEnv; });

it.each([
  ['tjg.gg', 'normal', 'https://tjg.gg', true],
  ['college.tjg.gg', 'college', 'https://college.tjg.gg', true],
  ['beta.tjg.gg', 'normal', 'https://tjg.gg', false],
  ['college.beta.tjg.gg', 'college', 'https://college.tjg.gg', false],
  ['thatjoshguy.me', 'normal', 'https://tjg.gg', true],
  ['college.thatjoshguy.me', 'college', 'https://college.tjg.gg', true],
  ['beta.thatjoshguy.me', 'normal', 'https://tjg.gg', false],
  ['college.beta.thatjoshguy.me', 'college', 'https://college.tjg.gg', false],
  ['website-git-beta.vercel.app', 'normal', 'https://tjg.gg', false],
] as const)('serves metadata and sitemap for host %s regardless of content override cookies', async (host, edition, canonical, indexable) => {
  (headers as jest.Mock).mockResolvedValue(new Headers({ host: 'localhost:3100', 'x-forwarded-host': host }));
  const metadata = await routeMetadata('/blog', 'Blog', 'Blog description');
  expect(metadata.alternates?.canonical).toBe(`${canonical}/blog`);
  expect(metadata.robots).toEqual(indexable ? undefined : { index: false, follow: true });
  const rules = await (await robots()).text();
  expect(rules).toContain('Content-Signal: ai-train=no, search=' + (indexable ? 'yes' : 'no') + ', ai-input=no');
  const urls = await sitemap();
  if (indexable) {
    expect(rules).toContain(`${canonical}/sitemap.xml`);
    expect(fetchPublicSitemapPosts).toHaveBeenCalledWith(edition);
    expect(urls.at(-1)?.url).toBe(`${canonical}/blog/example`);
  } else {
    expect(rules).toContain('Disallow: /');
    expect(urls).toEqual([]);
    expect(fetchPublicSitemapPosts).not.toHaveBeenCalled();
  }
});

it('keeps the developer component playground and its metadata out of the index on public hosts', async () => {
  (headers as jest.Mock).mockResolvedValue(new Headers({ host: 'tjg.gg' }));
  const { generateMetadata } = await import('../app/playground/layout');
  const metadata = await generateMetadata();
  expect(metadata.robots).toEqual({ index: false, follow: true });
  expect(metadata.title).toBe('Component Playground | That Josh Guy');
});

it('keeps an edition-override blog preview out of the index without changing host canonicals', async () => {
  (headers as jest.Mock).mockResolvedValue(new Headers({ host: 'tjg.gg' }));
  const { generateMetadata } = await import('../app/blog/layout');
  const metadata = await generateMetadata();
  expect(metadata.robots).toEqual({ index: false, follow: true });
  expect(metadata.alternates?.canonical).toBe('https://tjg.gg/blog');
});
