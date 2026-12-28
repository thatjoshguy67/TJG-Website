// Samsung Internet can paint the wallpaper behind the status icons only
// when there is real document space above the visible part of the page.
export function homeScrollY() {
  const offset = Number(document.documentElement.dataset.homeOffset);
  if (!offset) return window.scrollY;
  const y = window.scrollY - offset;
  return y > .5 ? y : 0; // Scroll positions round to device pixels.
}
