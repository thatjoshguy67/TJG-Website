import type { ImageLoaderProps } from 'next/image';

// Preserve crop, hotspot and other Sanity parameters. Only the rendered
// thumbnail is resized here. The reader and lightbox retain their source.
export function thumbnailLoader(src: string) {
  if (!src.startsWith('https://cdn.sanity.io/images/')) return undefined;
  return ({ src, width, quality }: ImageLoaderProps) => {
    const url = new URL(src);
    url.searchParams.set('w', String(width));
    url.searchParams.set('q', String(quality ?? 75));
    url.searchParams.set('auto', 'format');
    return url.toString();
  };
}
