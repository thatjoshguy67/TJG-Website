import Negotiator from 'negotiator';
import { NextRequest, NextResponse } from 'next/server';

export function proxy(request: NextRequest) {
  const accept = request.headers.get('accept') || '';
  const markdown = request.nextUrl.pathname !== '/blog/feed.xml' && ['GET', 'HEAD'].includes(request.method) && !request.headers.has('rsc')
    && /(?:^|,)\s*text\/markdown\s*(?:[;,]|$)/i.test(accept)
    && new Negotiator({ headers: { accept } }).mediaType(['text/html', 'text/markdown']) === 'text/markdown';
  const target = request.nextUrl.clone();
  const headers = new Headers(request.headers);
  headers.set('x-markdown-path', target.pathname);
  target.pathname = '/agent-markdown';
  const response = markdown ? NextResponse.rewrite(target, { request: { headers } }) : NextResponse.next();

  if (request.nextUrl.pathname === '/') {
    response.headers.set('Link', '</.well-known/api-catalog>; rel="api-catalog", </.well-known/ai-catalog.json>; rel="ai-catalog"');
  }
  return response;
}

export const config = { matcher: ['/', '/blog', '/blog/:slug', '/blog/:slug/:section', '/shop', '/contact', '/settings', '/settings/about', '/settings/feature-flags', '/playground'] };
