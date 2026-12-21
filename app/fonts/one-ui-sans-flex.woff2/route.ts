import { getOneUiSansFlexEnabled } from '../../../lib/getOneUiSansFlexFlag';

const repository = 'thatjoshguy67/OneUISansFlex';

// Only cache the public revision, never the result of a visitor's flag check.
// Both faces follow pushes to main without a website build. If GitHub's API
// is unavailable or throttled the public branch URL still serves the font.
async function revision() {
  try {
    const response = await fetch(`https://api.github.com/repos/${repository}/commits/main`, {
      headers: { Accept: 'application/vnd.github.sha' },
      next: { revalidate: 60 },
      signal: AbortSignal.timeout(2000),
    });
    if (response.ok) {
      const sha = (await response.text()).trim();
      if (/^[0-9a-f]{40}$/.test(sha)) return sha;
    }
  } catch { /* Fall through to the public branch. */ }
  return 'main';
}

export async function GET(request: Request) {
  if (!(await getOneUiSansFlexEnabled())) {
    return new Response(null, { status: 404, headers: { 'Cache-Control': 'no-store' } });
  }
  const face = new URL(request.url).searchParams.get('subset') === 'latin' ? 'Latin' : 'VF';
  const ref = await revision();
  // The CDN serves the bytes directly. Only immutable commit URLs get a long TTL.
  const location = ref === 'main'
    ? `https://raw.githubusercontent.com/${repository}/main/fonts/OneUISansFlex-${face}.woff2`
    : `https://cdn.jsdelivr.net/gh/${repository}@${ref}/fonts/OneUISansFlex-${face}.woff2`;
  return new Response(null, {
    status: 307,
    headers: { Location: location, 'Cache-Control': 'private, no-cache' },
  });
}
