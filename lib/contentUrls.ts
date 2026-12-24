/** URL rules shared by HTML normalization and embed enhancement. */
export const EMBED_HOSTS = ['www.youtube.com', 'youtube.com', 'www.youtube-nocookie.com', 'player.vimeo.com', 'open.spotify.com', 'embed.figma.com', 'www.figma.com', 'docs.google.com', 'www.google.com', 'forms.office.com', 'sketchfab.com'];
export function safeContentHref(value: string, media = false): string {
  const input = value.trim();
  if (!input || /[\u0000-\u0020\u007f\\]/.test(input)) return '';
  if (/^\/(?!\/)/.test(input) || input.startsWith('#')) return input;
  try {
    const url = new URL(input);
    if (url.username || url.password) return '';
    return (media ? ['https:'] : ['https:', 'http:', 'mailto:', 'tel:']).includes(url.protocol) ? input : '';
  } catch { return ''; }
}
export function safeEmbedHref(value: string): string {
  try {
    const u = new URL(value);
    return u.protocol === 'https:' && !u.username && !u.password && !u.port && EMBED_HOSTS.includes(u.hostname) ? u.href : '';
  } catch { return ''; }
}
export function embedTitle(src: string): string {
  try { const u = new URL(src); return `${u.hostname} embedded content — ${u.pathname.split('/').filter(Boolean).at(-1) || 'media'}`; }
  catch { return 'Embedded content'; }
}

/** Normalize migrated website canonicals without rewriting external publishers. */
export function canonicalContentHref(value: string): string {
  const href = safeContentHref(value);
  if (!href) return '';
  try {
    const url = new URL(href);
    const migratedHosts: Record<string, string> = {
      'tjg.gg': 'tjg.gg',
      'college.tjg.gg': 'college.tjg.gg',
      'www.tjg.gg': 'tjg.gg',
      'beta.tjg.gg': 'tjg.gg',
      'college.beta.tjg.gg': 'college.tjg.gg',
      'thatjoshguy.me': 'tjg.gg',
      'www.thatjoshguy.me': 'tjg.gg',
      'college.thatjoshguy.me': 'college.tjg.gg',
      'beta.thatjoshguy.me': 'tjg.gg',
      'college.beta.thatjoshguy.me': 'college.tjg.gg',
    };
    if (['http:', 'https:'].includes(url.protocol) && Object.hasOwn(migratedHosts, url.hostname) && !url.port) {
      url.protocol = 'https:';
      url.hostname = migratedHosts[url.hostname];
      return url.href;
    }
  } catch { /* Relative references retain their existing metadata behavior. */ }
  return href;
}

/** Canonicals are HTTP(S) document URLs, never fragment, mail or telephone links.
 * Resolve relative CMS values against the production edition, not the preview host.
 */
export function resolvePostCanonical(value: string | undefined, canonicalOrigin: string, slug: string): string {
  const fallback = `${canonicalOrigin}/blog/${encodeURIComponent(slug)}`;
  const href = canonicalContentHref(value || '');
  if (!href || href.startsWith('#')) return fallback;
  try {
    const url = new URL(href, canonicalOrigin);
    if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password) return fallback;
    url.hash = '';
    // Next serves document routes without trailing slashes.
    if (url.origin === canonicalOrigin && !url.search &&
        url.pathname.replace(/\/$/, '') === new URL(fallback).pathname) return fallback;
    return url.href;
  } catch {
    return fallback;
  }
}

export function isSelfCanonicalPost(value: string | undefined, canonicalOrigin: string, slug: string): boolean {
  return resolvePostCanonical(value, canonicalOrigin, slug) === resolvePostCanonical(undefined, canonicalOrigin, slug);
}

export function opensExternally(value: string): boolean {
  const href = safeContentHref(value);
  return /^https?:/i.test(href) && !/^(?:https?:\/\/)(?:(?:www|college|beta|college\.beta)\.)?(?:tjg\.gg|thatjoshguy\.me)(?:[/?#]|$)/i.test(href);
}
