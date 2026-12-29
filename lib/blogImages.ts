import 'server-only';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { getImageProps } from 'next/image';
import remotePatterns from './imageRemotePatterns.json';

// Reading width is user-configurable. Avoid undersizing wide desktop layouts.
export const BLOG_IMAGE_SIZES = '(max-width: 699px) calc(100vw - 40px), calc(100vw - 112px)';
export const LEADING_IMAGE_TEXT_LIMIT = 400;

function canOptimize(src: string): boolean {
  if (/^\/images\/[^?#]+\.(?:png|jpe?g|webp|avif)(?:[?#]|$)/i.test(src)) return true;
  try {
    const url = new URL(src);
    if (url.protocol !== 'https:' || url.port || url.username || url.password) return false;
    if (/\.(?:svg|gif)$/i.test(url.pathname)) return false;
    return remotePatterns.some(pattern => {
      const hostnameMatches = pattern.hostname.startsWith('*.')
        ? url.hostname.endsWith(pattern.hostname.slice(1)) && url.hostname.split('.').length === pattern.hostname.split('.').length
        : url.hostname === pattern.hostname;
      return hostnameMatches && (!pattern.pathname || url.pathname.startsWith(pattern.pathname.replace(/\*\*$/, '')));
    });
  } catch { return false; }
}

/** Only generate optimizer URLs for sources accepted by the site's image config. */
export function optimizedBlogImageAttributes(src: string, lazy = false): Record<string, string> {
  if (!canOptimize(src)) return {};
  const { props } = getImageProps({ src, alt: '', fill: true, sizes: BLOG_IMAGE_SIZES });
  return { src: props.src, srcset: props.srcSet || '', sizes: lazy ? `auto, ${BLOG_IMAGE_SIZES}` : BLOG_IMAGE_SIZES, 'data-full': src };
}

type PreparedImage = {
  variants: { src: string; width: number; height: number }[];
  preview: string;
};

// The build writes this server-only index. A clean dev checkout and posts
// published after the build continue to use the regular image optimizer.
function readPreparedImages(): Record<string, PreparedImage> {
  try {
    return JSON.parse(readFileSync(join(process.cwd(), 'lib/blog-media.generated.json'), 'utf8'));
  } catch {
    return {};
  }
}
const prepared = readPreparedImages();

export function preparedBlogImageAttributes(src: string, lazy: boolean): Record<string, string> | undefined {
  const image = prepared[src];
  const largest = image?.variants.at(-1);
  if (!largest) return;
  return {
    src: largest.src,
    srcset: image.variants.map(v => `${v.src} ${v.width}w`).join(', '),
    sizes: lazy ? `auto, ${BLOG_IMAGE_SIZES}` : BLOG_IMAGE_SIZES,
    width: String(largest.width),
    height: String(largest.height),
    'data-full': src,
    'data-article-preview': image.preview,
  };
}
