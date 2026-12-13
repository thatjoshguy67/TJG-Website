import { fetchBlogPage } from '../../../lib/blog';
import { getBlogEdition, getCanonicalSiteUrl } from '../../../lib/siteEdition';

function xml(value: string) {
  return value
    .replace(/[\x00-\x08\x0b\x0c\x0e-\x1f]/g, '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;');
}
export async function GET() {
  const [edition, { posts }] = await Promise.all([getBlogEdition(), fetchBlogPage({ perPage: 30 })]);
  const origin = getCanonicalSiteUrl(edition);
  const title = 'That Josh Guy' + (edition === 'college' ? ' · College' : '');
  const items = posts.map((p) => {
    const url = xml(origin + '/blog/' + encodeURIComponent(p.slug));
    const date = new Date(p.date);
    return `<item><title>${xml(p.title.rendered)}</title><link>${url}</link><guid isPermaLink="false">${xml(origin + '/' + p.id)}</guid>
    ${Number.isFinite(date.getTime()) ? '<pubDate>' + date.toUTCString() + '</pubDate>' : ''}<description>${xml(p.excerpt.rendered)}</description></item>`;
  });
  return new Response(
    `<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>${title}</title>
  <link>${origin}/blog</link><description>Recent articles from ${title}</description>${items.join('')}</channel></rss>`,
    {
      headers: {
        'Content-Type': 'application/rss+xml; charset=utf-8',
        'Cache-Control': 'private, max-age=300',
      },
    },
  );
}
