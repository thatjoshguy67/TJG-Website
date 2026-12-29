import { sanitizeBlogHtml } from '../lib/sanitizeBlogHtml';

jest.mock('node:fs', () => {
  const fs = jest.requireActual('node:fs');
  return {
    ...fs,
    readFileSync: (file: string, ...args: unknown[]) => String(file).endsWith('blog-media.generated.json')
      ? JSON.stringify({
        'https://site.wordpress.com/photo.png': {
          variants: [
            { src: '/blog-media/small.webp', width: 480, height: 240 },
            { src: '/blog-media/large.webp', width: 960, height: 480 },
          ],
          preview: 'UklGRg==',
        },
      })
      : fs.readFileSync(file, ...args),
  };
});

it('renders prepared responsive sources with original lightbox URLs and trusted previews', () => {
  const html = sanitizeBlogHtml('<img src="https://site.wordpress.com/photo.png" data-article-preview="untrusted" srcset="evil">');
  expect(html).toContain('src="/blog-media/large.webp"');
  expect(html).toContain('srcset="/blog-media/small.webp 480w, /blog-media/large.webp 960w"');
  expect(html).toContain('data-full="https://site.wordpress.com/photo.png"');
  expect(html).toContain('data-article-preview="UklGRg=="');
  expect(html).toContain('height="480"');
  expect(html).not.toMatch(/untrusted|evil|_next\/image/);
});

it('retains optimization for unknown assets and strips CMS-supplied previews', () => {
  const html = sanitizeBlogHtml('<img src="https://site.wordpress.com/new.png" data-article-preview="untrusted">');
  expect(html).toContain('/_next/image');
  expect(html).not.toContain('data-article-preview');
});
