// Fixed controls can already move when Android retracts its browser chrome.
// Measure their actual containing edge instead of assuming it is innerHeight.
export function followSearchViewport(anchor: HTMLElement) {
  const viewport = window.visualViewport;
  if (!viewport) return;
  let frame = 0;
  const update = () => {
    frame = 0;
    const bottom = parseFloat(getComputedStyle(anchor).bottom) || 0;
    const fixedEdge = anchor.getBoundingClientRect().bottom + bottom;
    const covered = fixedEdge - (viewport.offsetTop + viewport.height);
    anchor.style.setProperty('--post-search-visible-height', `${viewport.height}px`);
    // Replace the resting safe-area/tab-bar spacing while the keyboard is up.
    if (covered > 1 && viewport.scale <= 1.01) {
      anchor.style.bottom = `${Math.round(covered) + 8}px`;
    } else {
      anchor.style.removeProperty('bottom');
    }
  };
  const schedule = () => { if (!frame) frame = requestAnimationFrame(update); };
  update();
  viewport.addEventListener('resize', schedule);
  viewport.addEventListener('scroll', schedule);
  window.addEventListener('resize', schedule);
  anchor.addEventListener('focusin', schedule);
  return () => {
    cancelAnimationFrame(frame);
    viewport.removeEventListener('resize', schedule);
    viewport.removeEventListener('scroll', schedule);
    window.removeEventListener('resize', schedule);
    anchor.removeEventListener('focusin', schedule);
    anchor.style.removeProperty('bottom');
    anchor.style.removeProperty('--post-search-visible-height');
  };
}
