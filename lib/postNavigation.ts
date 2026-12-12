export function isArticleHeading(element: HTMLElement) {
  return !element.closest('[data-rich-block], .rich-blog-accordion, [hidden], .ui-subheader')
    && element.getClientRects().length > 0 && Boolean(element.textContent?.trim());
}

/** Include the fading edge of the toolbar blur when positioning a heading. */
export function postHeadingOffset() {
  let bottom = 80;
  document.querySelectorAll<HTMLElement>('.top-app-bar, .progressive-blur-overlay--top').forEach(element => {
    if (!element.getClientRects().length) return;
    const rect = element.getBoundingClientRect();
    if (rect.top <= 80) bottom = Math.max(bottom, rect.bottom);
  });
  return bottom + 24;
}

/** Keep the chosen heading aligned while lazy media settles; user input cancels it. */
export function scrollToPostHeading(target: HTMLElement | null, fallback = 0) {
  let timer = 0, frame = 0, corrections = 0, expiry = 0;
  let resize: ResizeObserver | undefined;
  const destination = () => Math.max(0, Math.min(document.documentElement.scrollHeight - window.innerHeight,
    target ? target.getBoundingClientRect().top + window.scrollY - postHeadingOffset() : fallback));
  const stop = () => {
    clearTimeout(timer); clearTimeout(expiry); cancelAnimationFrame(frame); resize?.disconnect();
    window.removeEventListener('scroll', schedule); window.removeEventListener('scrollend', settle);
    for (const event of ['wheel', 'touchstart', 'pointerdown', 'keydown']) window.removeEventListener(event, stop);
  };
  const settle = () => {
    clearTimeout(timer); cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => {
      const top = destination();
      if ((!target || target.isConnected) && Math.abs(top - window.scrollY) > 1 && corrections++ < 4) {
        window.scrollTo({ top, behavior: 'instant' }); settle();
      } else if (corrections >= 4) stop();
      else timer = window.setTimeout(stop, 240);
    });
  };
  const schedule = () => { clearTimeout(timer); timer = window.setTimeout(settle, 140); };
  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('scrollend', settle);
  for (const event of ['wheel', 'touchstart', 'pointerdown', 'keydown']) window.addEventListener(event, stop, { passive: true });
  const article = target?.closest('.post-reader, .body-text');
  if (article) { resize = new ResizeObserver(schedule); resize.observe(article); }
  expiry = window.setTimeout(stop, 2000);
  window.scrollTo({ top: destination(), behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
  schedule();
  return stop;
}
