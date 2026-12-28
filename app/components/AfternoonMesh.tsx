'use client';

import { homeScrollY } from './homeScroll';
import { useEffect, useRef } from 'react';

const light = [0xdaf6ff, 0xf3f2ff, 0x37aeff, 0x45f1d5, 0x819aff];
const dark = [0x00345e, 0x121c53, 0x008aff, 0x00adaa, 0x6354ff];
const width = 112, height = 88;

function smooth(value: number) {
  const t = Math.max(0, Math.min(1, value));
  return t * t * (3 - 2 * t);
}

const tint = (weight: number) => weight * (.5 + .5 * weight);

// Twidget's afternoon field. Sample at low resolution and let the browser
// interpolate the soft colour transitions at the device's native resolution.
function paint(image: ImageData, night: boolean, wide: number, phase: number) {
  const palette = night ? dark : light;
  const strength = night ? .68 : .82;
  const { data } = image;
  for (let row = 0, i = 0; row < height; row++) {
    const v = row / (height - 1);
    const drift = .12 * Math.sin(phase + 5 * v) + .05 * Math.cos(2 * phase - 3 * v);
    for (let col = 0; col < width; col++, i += 4) {
      const u = col / (width - 1);
      const x = u - 4 * u * (1 - u) * drift;
      const lift = (.1 + .025 * wide) * Math.cos(phase - 3.6 * x + 1.8 * v);
      const y = v - 4 * v * (1 - v) * lift;
      const side = smooth(x + .12 * Math.sin(5 * y - .7));
      const depth = y + (.11 + .05 * wide) * Math.sin(4.2 * x + 2.3 * y - .7);
      const sky = tint((.1 + .86 * side) * (1 - smooth((depth + .02) / .65)));
      const haze = tint((.94 - .86 * side) * (1 - smooth(Math.abs(depth - .43 - .08 * wide) / .52)));
      const horizon = tint((.18 + .72 * side) * smooth((depth - .29) / .51) * (1 - .7 * smooth((y - .72) / .38)));
      for (let c = 0; c < 3; c++) {
        const shift = 16 - c * 8;
        const base = (palette[0] >> shift & 255) * (1 - y) + (palette[1] >> shift & 255) * y;
        data[i+c] = base + strength * (sky * ((palette[2] >> shift & 255) - base)
          + haze * ((palette[3] >> shift & 255) - base) + horizon * ((palette[4] >> shift & 255) - base));
      }
      if (!night) {
        const peak = Math.max(1, data[i], data[i+1], data[i+2]);
        const gain = 1 + .8 * (255 - peak) / peak;
        for (let c = 0; c < 3; c++) data[i+c] *= gain;
      }
      data[i+3] = 255;
    }
  }
}

export default function AfternoonMesh() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current!;
    const hero = canvas.closest('.hero-section')!;
    const layer = canvas.closest<HTMLElement>('.hero-backdrop')!;
    const context = canvas.getContext('2d');
    if (!context) return;
    const ios = document.documentElement.dataset.browser === 'ios';
    // Extend the last scanline through the scroll distance without stretching
    // the initial artwork or moving a layer in sync with Safari's toolbar.
    if (ios) {
      canvas.height = height * 2;
    }
    const image = context.createImageData(width, canvas.height);
    // The field takes 18 seconds to cycle. Interpolate nearby samples rather
    // than repeating the trigonometry for every pixel on every frame.
    const interval = 250;
    let previous = context.createImageData(width, height);
    let next = context.createImageData(width, height);
    let sampleTime = -Infinity;
    function interpolate(time: number) {
      if (time >= sampleTime + interval) {
        const start = Math.floor(time / interval) * interval;
        if (start === sampleTime + interval) [previous, next] = [next, previous];
        else paint(previous, night, wide, start * Math.PI / 9000);
        sampleTime = start;
        paint(next, night, wide, (start + interval) * Math.PI / 9000);
      }
      const mix = (time - sampleTime) / interval;
      const a = previous.data, b = next.data, result = image.data;
      for (let i = 0; i < a.length; i++) result[i] = a[i] + (b[i] - a[i]) * mix;
    }
    // Reuse the tiny mesh bitmap at the two viewport edges. Only the narrow
    // strips paint, and they fall back to the page colour when the mesh stops.
    const overlays = Array.from(document.querySelectorAll<HTMLElement>('.progressive-blur-overlay'));
    const edges = ios ? [] : overlays.map(overlay => {
      const edge = document.createElement('canvas');
      edge.width = width;
      edge.height = height;
      edge.className = 'home-edge';
      overlay.append(edge);
      return { edge, ctx: edge.getContext('2d') };
    });
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    const scheme = matchMedia('(prefers-color-scheme: dark)');
    let frame = 0, wide = 0, night = false, visible = false;
    let atTop: boolean | undefined;
    let heroHeight = hero.clientHeight;
    function draw(time: number) {
      if (!visible || !context) return;
      if (reduced.matches) paint(image, night, wide, 0);
      else interpolate(time);
      if (ios) {
        const stride = width * 4;
        const last = (height - 1) * stride;
        for (let i = last + stride; i < image.data.length; i += stride) {
          image.data.copyWithin(i, last, last + stride);
        }
      }
      context.putImageData(image, 0, 0);
      if (!atTop) for (const { ctx } of edges) ctx?.putImageData(image, 0, 0);
      if (!reduced.matches) frame = requestAnimationFrame(draw);
    }
    function scroll() {
      const y = homeScrollY();
      // At rest there is no content to fade into the viewport edges.
      if (atTop !== (y <= 0)) {
        atTop = y <= 0;
        for (const overlay of overlays) overlay.style.visibility = atTop ? 'hidden' : '';
        if (!atTop) for (const { ctx } of edges) ctx?.putImageData(image, 0, 0);
      }
      const opacity = 1 - smooth(y / (.85 * heroHeight));
      if (layer.style.opacity !== String(opacity)) {
        layer.style.opacity = String(opacity);
        for (const { edge } of edges) edge.style.opacity = String(opacity);
        // Restore ordinary content fades as the sky disappears.
        if (ios) {
          const fade = String(1 - smooth(opacity * 5));
          for (const overlay of overlays) overlay.style.setProperty('--ios-edge-opacity', fade);
        }
      }
      const show = opacity > 0 && !document.hidden;
      if (show === visible) return;
      visible = show;
      cancelAnimationFrame(frame);
      if (show) draw(performance.now());
    }
    function refresh() {
      const theme = document.documentElement.dataset.theme;
      night = theme === 'dark' || (theme !== 'light' && scheme.matches);
      wide = smooth((window.innerWidth - 400) / 600);
      visible = false;
      sampleTime = -Infinity;
      cancelAnimationFrame(frame);
      scroll();
    }
    const resize = new ResizeObserver(() => {
      heroHeight = hero.clientHeight;
      scroll();
    });
    resize.observe(hero);
    const observer = new MutationObserver(refresh);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    scheme.addEventListener('change', refresh);
    reduced.addEventListener('change', refresh);
    window.addEventListener('scroll', scroll, { passive: true });
    window.addEventListener('resize', refresh);
    document.addEventListener('visibilitychange', scroll);
    refresh();
    return () => {
      cancelAnimationFrame(frame);
      for (const { edge } of edges) edge.remove();
      for (const overlay of overlays) {
        overlay.style.removeProperty('--ios-edge-opacity');
        overlay.style.removeProperty('visibility');
      }
      resize.disconnect();
      observer.disconnect();
      scheme.removeEventListener('change', refresh);
      reduced.removeEventListener('change', refresh);
      window.removeEventListener('scroll', scroll);
      window.removeEventListener('resize', refresh);
      document.removeEventListener('visibilitychange', scroll);
    };
  }, []);
  return <canvas ref={ref} width={width} height={height} />;
}
