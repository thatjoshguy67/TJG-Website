/** Edge hints track the scroller, including after resize, zoom and font load. */
export function observeTableEdges(frame: HTMLElement) {
  const update = () => {
    const remaining = frame.scrollWidth - frame.clientWidth - frame.scrollLeft;
    frame.toggleAttribute('data-more-left', frame.scrollLeft > 1);
    frame.toggleAttribute('data-more-right', remaining > 1);
  };
  update();
  frame.addEventListener('scroll', update, {passive:true});
  const observer = typeof ResizeObserver === 'undefined' ? undefined : new ResizeObserver(update);
  observer?.observe(frame);
  const table = frame.querySelector('table');
  if (table) observer?.observe(table);
  return () => {
    observer?.disconnect();
    frame.removeEventListener('scroll', update);
  };
}
