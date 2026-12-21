import { processedArticle } from '../lib/processedArticle';
import { processContentWithEmbeds } from '../lib/blogContentProcessing';
import { thumbnailLoader } from '../lib/thumbnailLoader';

test('article reuse respects source edits and sanitisation', () => {
  const body = '<p>Test</p>'.repeat(900);
  for (const html of [body, body, body + '<script>alert(1)</script><p>New text</p>']) {
    expect(processedArticle(html)).toBe(processContentWithEmbeds(html));
    expect(processedArticle(html)).not.toContain('<script');
  }
});

test('thumbnail resizing preserves the original crop and leaves other hosts alone', () => {
  const src = 'https://cdn.sanity.io/images/test/production/file.png?rect=3,4,20,10&w=1200';
  const result = new URL(thumbnailLoader(src)!({ src, width: 384, quality: 90 }));
  expect(Object.fromEntries(result.searchParams)).toEqual({
    rect: '3,4,20,10', w: '384', q: '90', auto: 'format',
  });
  expect(thumbnailLoader('/images/preview.png')).toBeUndefined();
  expect(thumbnailLoader('https://example.com/other.jpg')).toBeUndefined();
});
