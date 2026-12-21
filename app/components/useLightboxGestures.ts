import { useCallback, useEffect, useRef, useState, type PointerEvent } from 'react';

type Point = { x: number; y: number };
const fit = { x: 0, y: 0, scale: 1 };
const maxZoom = 5;
const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
const midpoint = (a: Point, b: Point) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });

export function useLightboxGestures(onSwipe: (direction: number) => void, close: () => void) {
  const stage = useRef<HTMLDivElement>(null);
  const image = useRef<HTMLImageElement>(null);
  const pointers = useRef(new Map<number, Point>());
  const start = useRef<Point | null>(null);
  const lastTap = useRef<{ point: Point; time: number } | null>(null);
  const [view, setView] = useState(fit);

  // Accumulate every wheel/pinch delta, but only measure and render once
  // per frame. Dropping intermediate deltas changes the gesture anchor.
  const pending = useRef<Array<{ factor: number; from?: Point; to?: Point }>>([]);
  const paint = useRef(0);
  const cancel = useCallback(() => {
    cancelAnimationFrame(paint.current);
    paint.current = 0;
    pending.current = [];
  }, []);

  const reset = useCallback(() => {
    cancel();
    pointers.current.clear();
    start.current = lastTap.current = null;
    setView(fit);
  }, [cancel]);

  // Keep the pixel under the gesture anchor in place. Clamp each axis against
  // the fitted image, so a portrait image never drifts off to one side.
  const flush = useCallback(() => {
    paint.current = 0;
    const changes = pending.current;
    pending.current = [];
    const frame = stage.current?.getBoundingClientRect();
    const img = image.current;
    if (!frame || !img?.naturalWidth) return;
    const width = img.offsetWidth, height = img.offsetHeight;
    setView(initial => changes.reduce((previous, { factor, from, to }) => {
      const scale = Math.min(maxZoom, Math.max(1, previous.scale * factor));
      if (scale === 1) return fit;
      const axis = (key: 'x' | 'y', size: number, viewport: number) => {
        const limit = Math.max(0, (size * scale - viewport) / 2);
        const anchor = from ? from[key] - frame[key] - viewport / 2 : 0;
        const delta = from && to ? to[key] - from[key] : 0;
        const offset = anchor + delta + (previous[key] - anchor) * scale / previous.scale;
        return Math.max(-limit, Math.min(limit, offset));
      };
      return { scale, x: axis('x', width, frame.width), y: axis('y', height, frame.height) };
    }, initial));
  }, []);

  const transform = useCallback((factor: number, from?: Point, to = from) => {
    pending.current.push({ factor, from, to });
    if (!paint.current) paint.current = requestAnimationFrame(flush);
  }, [flush]);

  useEffect(() => {
    const el = stage.current!;
    const resize = new ResizeObserver(() => transform(1));
    resize.observe(el);
    const wheel = (event: WheelEvent) => {
      if (event.ctrlKey || event.metaKey || !event.deltaY) return;
      event.preventDefault();
      const delta = event.deltaY * (event.deltaMode === 1 ? 16 : 1);
      transform(Math.exp(-Math.max(-100, Math.min(100, delta)) * .004), { x: event.clientX, y: event.clientY });
    };
    el.addEventListener('wheel', wheel, { passive: false });
    return () => {
      cancel();
      resize.disconnect();
      el.removeEventListener('wheel', wheel);
    };
  }, [cancel, transform]);

  const handlers = {
    onPointerDown(event: PointerEvent<HTMLDivElement>) {
      if (event.button !== 0 || pointers.current.size >= 2) return;
      const point = { x: event.clientX, y: event.clientY };
      const active = pointers.current;
      start.current = active.size ? null : point;
      if (active.size) lastTap.current = null;
      active.set(event.pointerId, point);
      (event.target as Element).setPointerCapture(event.pointerId);
    },
    onPointerMove(event: PointerEvent<HTMLDivElement>) {
      const active = pointers.current;
      const before = active.get(event.pointerId);
      if (!before) return;
      const after = { x: event.clientX, y: event.clientY };
      active.set(event.pointerId, after);
      if (active.size === 2) {
        const [a, b] = active.values();
        const other = a === after ? b : a;
        const factor = distance(after, other) / Math.max(1, distance(before, other));
        transform(factor, midpoint(before, other), midpoint(after, other));
      } else if (view.scale > 1) {
        transform(1, before, after);
      }
    },
    onLostPointerCapture(event: PointerEvent<HTMLDivElement>) {
      if (pointers.current.delete(event.pointerId)) start.current = null;
    },
    onPointerUp(event: PointerEvent<HTMLDivElement>) {
      if (!pointers.current.delete(event.pointerId) || !start.current) return;
      const point = { x: event.clientX, y: event.clientY };
      const dx = point.x - start.current.x, dy = point.y - start.current.y;
      start.current = null;
      if (view.scale === 1 && Math.abs(dx) > Math.max(44, Math.abs(dy) * 1.5)) {
        onSwipe(dx < 0 ? 1 : -1);
      } else if (Math.hypot(dx, dy) < 8) {
        if (event.target === stage.current) {
          if (view.scale > 1) reset();
          else close();
          return;
        }
        const last = lastTap.current;
        if (last && event.timeStamp - last.time < 320 && distance(point, last.point) < 28) {
          lastTap.current = null;
          if (view.scale > 1) reset();
          else transform(2, point);
        } else {
          lastTap.current = { point, time: event.timeStamp };
        }
      }
    },
  };

  return {
    stage, image, view, reset, handlers,
    canZoomIn: view.scale < maxZoom,
    zoom: (direction: number) => transform(direction > 0 ? 1.5 : 1 / 1.5),
    pan: (x: number, y: number) => transform(1, { x: 0, y: 0 }, { x, y }),
  };
}
