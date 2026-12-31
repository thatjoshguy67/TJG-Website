import { safeEmbedHref, embedTitle } from '../../lib/contentUrls';
import { whenNearViewport } from '../../lib/richBlog/nearViewport';

// Both sanitised frames and old Jetpack links keep a usable fallback until
// their provider has loaded. The link establishes the final dimensions.
export function enhanceWpBlockEmbeds(scope: ParentNode = document): () => void {
  const cleanups: Array<() => void> = [];
  const links = scope.querySelectorAll<HTMLAnchorElement>(
    'a.blog-embed-link[data-iframe-src], .wp-block-embed__wrapper a:is([data-src],[data-iframe-src])'
  );
  for (const link of links) {
    const src = safeEmbedHref(link.dataset.iframeSrc || link.dataset.src || '');
    if (!src || link.closest('.wp-block-embed__wrapper')?.querySelector('iframe')) continue;
    // The Figma viewer can block WebKit for seconds on startup. Exclude the
    // strip behind the floating search field before starting a deck. Keep
    // the original link usable and the same height until the frame is ready.
    const figma = new URL(src).hostname === 'embed.figma.com';
    cleanups.push(whenNearViewport(link, () => {
      if (!link.isConnected || link.closest('.blog-embed-slot')) return;
      const slot = document.createElement('div');
      slot.className = 'blog-embed-slot';
      const frame = document.createElement('iframe');
      frame.title = link.title || link.textContent?.trim() || embedTitle(src);
      frame.allowFullscreen = true;
      frame.allow = 'fullscreen; picture-in-picture';
      frame.referrerPolicy = 'strict-origin-when-cross-origin';
      frame.addEventListener('load', () => slot.classList.add('is-loaded'), { once: true });
      frame.src = src;
      link.replaceWith(slot);
      slot.append(link, frame);
      cleanups.push(() => slot.replaceWith(link));
    }, { rootMargin: figma ? '0px 0px -96px' : '0px', threshold: 0.35, dwellMs: 180 }));
  }
  return () => cleanups.forEach(cancel => cancel());
}
