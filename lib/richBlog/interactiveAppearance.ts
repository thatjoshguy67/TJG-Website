export type InteractiveTypography = { family: string; size: string; lineHeight: string; color: string };

export function similarBackground(a: ArrayLike<number>, b: ArrayLike<number>): boolean {
  const luminance = (rgb: ArrayLike<number>) => [0.2126, 0.7152, 0.0722].reduce((sum, weight, index) => {
    const channel = rgb[index] / 255;
    return sum + weight * (channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4);
  }, 0);
  const x = luminance(a), y = luminance(b);
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05) < 1.25;
}

/** Resolve CSS colours and alpha blending in the browser, including colour-mix(). */
export function interactiveNeedsOutline(frame: HTMLIFrameElement, layers: string[]): boolean {
  const canvas = document.createElement('canvas'); canvas.width = canvas.height = 1;
  const context = canvas.getContext('2d', { willReadFrequently: true });
  if (!context) return true;
  const paint = (colour: string) => { if (CSS.supports('color', colour)) { context.fillStyle = colour; context.fillRect(0, 0, 1, 1); } };
  paint('#fff');
  const ancestors: Element[] = [];
  for (let element = frame.parentElement; element; element = element.parentElement) ancestors.push(element);
  for (const element of ancestors.reverse()) paint(getComputedStyle(element).backgroundColor);
  const backdrop = context.getImageData(0, 0, 1, 1).data;
  for (const layer of layers) paint(layer);
  return similarBackground(backdrop, context.getImageData(0, 0, 1, 1).data);
}

export function interactiveTypography(frame: HTMLIFrameElement): InteractiveTypography {
  const prose = frame.closest('.body-text');
  const style = getComputedStyle(prose?.querySelector(':scope > p') || prose || frame.parentElement || frame);
  return { family: style.fontFamily.replace(/One UI Sans(?! APP VF)/g, 'One UI Sans APP VF'), size: style.fontSize, lineHeight: style.lineHeight, color: style.color };
}
