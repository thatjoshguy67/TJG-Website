import subsets from './flex-subsets.json';

const repository = 'thatjoshguy67/OneUISansFlex';

// Only cache the public revision, never the result of a visitor's flag check.
// Both faces follow pushes to main without a website build. If GitHub's API
// is unavailable or throttled the public branch URL still serves the font.
export async function revision() {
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

export function fontUrl(ref: string, face: 'Latin' | 'VF') {
  const path = `fonts/OneUISansFlex-${face}.woff2`;
  return ref === 'main'
    ? `https://raw.githubusercontent.com/${repository}/main/${path}`
    : `https://cdn.jsdelivr.net/gh/${repository}@${ref}/${path}`;
}

function face(url: string, fallback: string, range?: string) {
  return `@font-face{font-family:'One UI Sans Flex';font-weight:100 900;font-stretch:60% 151%;font-display:swap;src:url('${url}') format('woff2'),url('${fallback}') format('woff2');${range ? `unicode-range:${range};` : ''}}`;
}

// Do not combine locally generated glyphs with a newer public revision.
// A font push keeps working immediately, even before regenerating the split.
export function flexFaces(revision: string | null) {
  const ref = revision && /^[a-f0-9]{40}$/.test(revision) ? revision : subsets.revision;
  const latin = fontUrl(ref, 'Latin');
  const full = face(fontUrl(ref, 'VF'), fontUrl('main', 'VF'));
  const { western, extended } = subsets;
  if (ref !== subsets.revision) {
    return { preload: latin, css: full + face(latin, fontUrl('main', 'Latin'), western.range + ',' + extended.range) };
  }
  return {
    preload: western.url,
    css: full + face(extended.url, latin, extended.range) + face(western.url, latin, western.range),
  };
}
