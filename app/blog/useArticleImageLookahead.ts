import { useEffect, type RefObject } from 'react';

type NetworkNavigator = Navigator & { connection?: { saveData?: boolean; effectiveType?: string } };

export function useArticleImageLookahead(ref: RefObject<HTMLElement | null>, content: unknown) {
  // Keep previews independent of speculative requests, including on Data Saver.
  useEffect(() => {
    const scope = ref.current;
    if (!scope) return;
    const controller = new AbortController();
    for (const image of scope.querySelectorAll<HTMLImageElement>('img[data-article-preview]')) {
      if (image.closest('.body-text, .native-slideshow__viewport') !== scope || image.complete) continue;
      const clear = () => image.style.removeProperty('background-image');
      image.style.backgroundImage = `url("data:image/webp;base64,${image.dataset.articlePreview}")`;
      image.addEventListener('load', clear, { once: true, signal: controller.signal });
      image.addEventListener('error', clear, { once: true, signal: controller.signal });
    }
    return () => controller.abort();
  }, [ref, content]);

  useEffect(() => {
    const scope = ref.current;
    const connection = (navigator as NetworkNavigator).connection;
    if (!scope || !('IntersectionObserver' in window) || !('ResizeObserver' in window)
      || connection?.saveData || connection?.effectiveType?.endsWith('2g')) return;

    // sizes="auto" only works on lazy images. Keep using the rendered column
    // width after promotion, including when the reading width changes.
    const sizes = new ResizeObserver(entries => {
      for (const { target, contentRect } of entries) {
        if (contentRect.width > 0) (target as HTMLImageElement).sizes = Math.ceil(contentRect.width) + 'px';
      }
    });
    const nearby = new IntersectionObserver(entries => {
      for (const { target, isIntersecting, boundingClientRect } of entries) {
        if (!isIntersecting || !boundingClientRect.width) continue;
        nearby.unobserve(target);
        const image = target as HTMLImageElement;
        if (image.complete || image.loading !== 'lazy') continue;
        if (image.sizes.startsWith('auto,')) {
          image.sizes = Math.ceil(boundingClientRect.width) + 'px';
          image.dataset.articleAutoSize = '';
          sizes.observe(image);
        }
        image.loading = 'eager';
      }
    }, { rootMargin: '2400px 0px 5200px' });

    // Each nested legacy fragment and dynamically mounted slideshow owns its images.
    for (const image of scope.querySelectorAll<HTMLImageElement>('img[loading="lazy"], img[data-article-auto-size]')) {
      if (image.closest('.body-text, .native-slideshow__viewport') !== scope) continue;
      if (image.hasAttribute('data-article-auto-size')) sizes.observe(image);
      if (!image.complete && image.loading === 'lazy') nearby.observe(image);
    }
    return () => {
      nearby.disconnect();
      sizes.disconnect();
    };
  }, [ref, content]);
}
