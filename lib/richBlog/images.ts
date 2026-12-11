import type { ImageConfig, RichImage } from './types';

export function richImageSource(image: RichImage | undefined, config: ImageConfig) {
  const match = image?.asset?._ref?.match(/^image-([a-zA-Z0-9]+)-(\d+)x(\d+)-(png|jpg|jpeg|webp|avif|gif|svg)$/);
  if (!match || !/^[a-z0-9]+$/i.test(config.projectId) || !/^[a-z0-9_.-]+$/i.test(config.dataset)) return null;
  const [, hash, widthText, heightText, extension] = match;
  const width = Number(widthText), height = Number(heightText);
  if (!width || !height) return null;
  const url = new URL(`https://cdn.sanity.io/images/${config.projectId}/${config.dataset}/${hash}-${width}x${height}.${extension}`);
  url.searchParams.set('auto', 'format'); url.searchParams.set('w', '1600'); url.searchParams.set('fit', 'max');
  const crop = image?.crop;
  if (crop && [crop.left, crop.right, crop.top, crop.bottom].every(value => Number.isFinite(value) && value >= 0 && value < 1)
    && crop.left + crop.right < 1 && crop.top + crop.bottom < 1) {
    const croppedWidth = Math.max(1, Math.round(width * (1 - crop.left - crop.right)));
    const croppedHeight = Math.max(1, Math.round(height * (1 - crop.top - crop.bottom)));
    url.searchParams.set('rect', [Math.round(width * crop.left), Math.round(height * crop.top), croppedWidth, croppedHeight].join(','));
    return { url: url.href, width: croppedWidth, height: croppedHeight };
  }
  return { url: url.href, width, height };
}
