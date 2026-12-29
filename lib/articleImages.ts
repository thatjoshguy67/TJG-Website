/** The sidebar and lightbox use the same article order, including offscreen slides. */
export function isArticleImage(img: HTMLImageElement) {
  return img.matches('.body-text img') &&
    !img.closest('.ko-compare, .rich-blog-compare, .wp-block-jetpack-image-compare, button, a');
}
