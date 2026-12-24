import { canonicalContentHref, resolvePostCanonical, isSelfCanonicalPost } from '../lib/contentUrls';

it.each([
  ['https://thatjoshguy.me/blog/oneui-design-kit', 'https://tjg.gg/blog/oneui-design-kit'],
  ['http://WWW.THATJOSHGUY.ME/blog/a%20b?q=a%2Fb#heading', 'https://tjg.gg/blog/a%20b?q=a%2Fb#heading'],
  ['https://college.thatjoshguy.me/blog/project', 'https://college.tjg.gg/blog/project'],
  ['https://beta.thatjoshguy.me/blog/post', 'https://tjg.gg/blog/post'],
  ['https://college.beta.thatjoshguy.me/blog/post', 'https://college.tjg.gg/blog/post'],
  ['https://sammyguru.com/article', 'https://sammyguru.com/article'],
  ['https://thatjoshguy.me.example.com/post', 'https://thatjoshguy.me.example.com/post'],
  ['/blog/post', '/blog/post'],
  ['javascript:alert(1)', ''],
])('normalizes the canonical %s without changing unrelated URLs', (input, expected) => {
  expect(canonicalContentHref(input)).toBe(expected);
});

describe('document canonical resolution', () => {
  const origin = 'https://tjg.gg';
  it.each([
    undefined, '', 'https://thatjoshguy.me/blog/kit',
    'http://tjg.gg/blog/kit', 'https://www.tjg.gg/blog/kit',
    'https://beta.tjg.gg/blog/kit', '/blog/kit', '/blog/kit/',
    'https://tjg.gg/blog/kit#section', '#section', 'mailto:foo@example.com',
    'tel:+123', 'javascript:alert(1)',
  ])('recognizes self-canonical or invalid value %s', input => {
    expect(resolvePostCanonical(input, origin, 'kit')).toBe(origin + '/blog/kit');
    expect(isSelfCanonicalPost(input, origin, 'kit')).toBe(true);
  });
  it.each([
    'https://sammyguru.com/article', 'https://college.tjg.gg/blog/kit',
    '/blog/different', 'https://tjg.gg/blog/kit?variant=1',
  ])('keeps deliberate alternate canonical %s out of sitemap', input => {
    expect(isSelfCanonicalPost(input, origin, 'kit')).toBe(false);
  });
  it('normalizes a college preview to the college public origin', () => {
    expect(resolvePostCanonical('https://college.beta.tjg.gg/blog/essay',
      'https://college.tjg.gg', 'essay')).toBe('https://college.tjg.gg/blog/essay');
  });
});
