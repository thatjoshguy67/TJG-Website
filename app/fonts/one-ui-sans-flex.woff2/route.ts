import { getOneUiSansFlexEnabled } from '../../../lib/getOneUiSansFlexFlag';

const fontUrl = 'https://api.github.com/repos/thatjoshguy67/OneUISansFlex/contents/fonts/OneUISansFlex-VF.woff2?ref=main';

function unavailable(status: number) {
  return new Response(null, { status, headers: { 'Cache-Control': 'no-store' } });
}

export async function GET(request: Request) {
  const token = process.env.ONE_UI_SANS_FLEX_TOKEN;
  if (!token || !(await getOneUiSansFlexEnabled())) return unavailable(404);

  // GitHub uses the blob SHA as the ETag. Revalidate main without transferring
  // the entire font again, even on a deployment built before the latest push.
  const previous = request.headers.get('If-None-Match');
  const headers = new Headers({
    Accept: 'application/vnd.github.raw+json',
    Authorization: `Bearer ${token}`,
  });
  if (previous && /^"[0-9a-f]{40}"$/.test(previous)) headers.set('If-None-Match', previous);

  const font = await fetch(fontUrl, {
    headers,
    cache: 'no-store',
    redirect: 'error',
    signal: AbortSignal.timeout(15000),
  }).catch(() => null);
  if (!font || (font.status !== 200 && font.status !== 304)) return unavailable(502);

  const responseHeaders = new Headers({
    // Multiple outline revisions can share a version number. Validate the
    // cached bytes by blob SHA on each load, including back-to-back previews.
    'Cache-Control': 'private, no-cache',
    'Content-Type': 'font/woff2',
  });
  const etag = font.headers.get('ETag');
  if (etag) responseHeaders.set('ETag', etag);
  return new Response(font.body, { status: font.status, headers: responseHeaders });
}
