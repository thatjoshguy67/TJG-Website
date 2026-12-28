import TurndownService from 'turndown';
import { getSiteContext } from '../../lib/siteEdition';

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const path = request.headers.get('x-markdown-path') || '';
  if (!/^\/(?:blog(?:\/[\w-]+){0,2}|shop|contact|settings(?:\/about|\/feature-flags)?|playground)?$/.test(path)) {
    return new Response(null, { status: 404 });
  }
  const site = await getSiteContext();
  // Only render public content. Never forward cookies, authorization or arbitrary hosts.
  const origin = !process.env.VERCEL && site.origin.startsWith('http://')
    ? 'http://localhost:' + (process.env.PORT || '3000') : site.canonicalOrigin;
  const url = new URL(path, origin);
  url.search = params.toString();
  const page = await fetch(url, {
    headers: { Accept: 'text/html', 'User-Agent': 'TJG-MarkdownBot' },
    redirect: 'manual', cache: 'no-store',
  });
  const location = page.headers.get('location');
  if (location && page.status >= 300 && page.status < 400) {
    return new Response(null, { status: page.status, headers: { Location: location } });
  }
  if (!page.headers.get('content-type')?.includes('text/html')) {
    return new Response(null, { status: page.status });
  }
  const converter = new TurndownService({ headingStyle: 'atx', codeBlockStyle: 'fenced' });
  converter.remove(['script', 'style', 'nav', 'noscript', 'button', 'template']);
  converter.remove(node => node.nodeName.toLowerCase() === 'svg' || node.getAttribute('role') === 'status');
  const markdown = converter.turndown(await page.text());
  return new Response(markdown + '\n', {
    status: page.status,
    headers: { 'Content-Type': 'text/markdown; charset=utf-8', 'Cache-Control': 'private, no-store', Vary: 'Accept' },
  });
}
