// Chrome can move fixed-bottom layers again after the keyboard resize event.
// While the keyboard covers the page, position search from the visible top.
export function followSearchViewport(anchor: HTMLElement) {
  const viewport = window.visualViewport;
  if (!viewport) return;
  let frame = 0;
  let settle = 0;
  const reset = () => {
    anchor.style.removeProperty('top');
    anchor.style.removeProperty('bottom');
    anchor.style.removeProperty('--search-keyboard-gap');
  };
  const update = () => {
    frame = 0;
    const visibleBottom = viewport.offsetTop + viewport.height;
    if (viewport.scale <= 1.01 && document.documentElement.clientHeight - visibleBottom > 1) {
      // Include any translation of the control and its current animated height.
      const extent = anchor.getBoundingClientRect().bottom - anchor.offsetTop;
      anchor.style.top = `${Math.round(visibleBottom - extent - 8)}px`;
      anchor.style.bottom = 'auto';
      anchor.style.setProperty('--search-keyboard-gap', '8px');
    } else {
      reset();
    }
    anchor.style.setProperty('--post-search-visible-height', `${viewport.height}px`);
  };
  const schedule = () => { if (!frame) frame = requestAnimationFrame(update); };
  const resize = () => {
    schedule();
    // The toolbar can settle silently after the final visualViewport event.
    clearTimeout(settle);
    settle = window.setTimeout(schedule, 400);
  };
  const observer = new ResizeObserver(() => { if (anchor.style.top) schedule(); });
  observer.observe(anchor);
  update();
  viewport.addEventListener('resize', resize);
  viewport.addEventListener('scroll', schedule);
  window.addEventListener('resize', resize);
  anchor.addEventListener('focusin', resize);
  return () => {
    cancelAnimationFrame(frame);
    clearTimeout(settle);
    observer.disconnect();
    viewport.removeEventListener('resize', resize);
    viewport.removeEventListener('scroll', schedule);
    window.removeEventListener('resize', resize);
    anchor.removeEventListener('focusin', resize);
    reset();
    anchor.style.removeProperty('--post-search-visible-height');
  };
}
