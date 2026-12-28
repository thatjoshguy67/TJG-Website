import { getSiteContext } from '../../lib/siteEdition';

export async function GET() {
  const site = await getSiteContext();
  const rules = site.indexable
    ? ['Allow: /', 'Disallow: /api/', 'Disallow: /settings', '', `Sitemap: ${site.canonicalOrigin}/sitemap.xml`]
    : ['Disallow: /'];
  return new Response([
    'User-agent: *',
    `Content-Signal: ai-train=no, search=${site.indexable ? 'yes' : 'no'}, ai-input=no`,
    ...rules, '',
  ].join('\n'), { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
}
