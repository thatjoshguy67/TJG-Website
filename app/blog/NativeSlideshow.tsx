'use client';

import { useArticleImageLookahead } from './useArticleImageLookahead';

import { ArrowLeft, ArrowRight } from '@thatjoshguy/oneui-icons';
import Image from 'next/image';
import './NativeSlideshow.css';
import { useLayoutEffect, useRef, useState } from 'react';

export interface SlideData {
  src: string;
  alt: string;
  caption?: string;
  original?: string;
  srcSet?: string;
  preview?: string;
  width?: number;
  height?: number;
}

interface NativeSlideshowProps {
  slides: SlideData[];
}

// M3 multi-browse uses fixed gutters, a 40–56px peek and dynamic
// medium items. Keep the photo scale independent of gallery length.
const GAP = 8;

function arrangement(width: number, count: number) {
  const small = Math.max(40, Math.min(56, width * .12));
  const largeCount = width >= 700 && count >= 4 ? 2 : 1;
  const available = width - GAP * Math.min(count - 1, largeCount + 1);
  const large = count === 1 ? width : count === 2 ? available * .65
    : (available - 1.5 * small) / (largeCount + .5);
  const medium = count === 2 ? available - large : (large + small) / 2;
  const last = count - largeCount;
  const full = Array<number>(largeCount).fill(large);
  const slots = Array.from({ length: last + 1 }, (_, index) => {
    const first = Math.max(0, Math.min(index - 1, count - largeCount - 2));
    const sizes = count === 1 ? full : count === 2
      ? (index === 0 ? [large, medium] : [medium, large])
      : index === 0 ? [...full, medium, small]
      : index === last ? [small, medium, ...full] : [small, ...full, medium];
    let left = 0;
    return sizes.map((size, offset) => {
      const slot = { index: first + offset, left, size };
      left += size + GAP;
      return slot;
    });
  });
  return { large, last, slots };
}

const DRAG_THRESHOLD_PX = 6;

export default function NativeSlideshow({ slides }: NativeSlideshowProps) {
  const viewportRef = useRef<HTMLDivElement>(null);
  useArticleImageLookahead(viewportRef, slides);
  const dragStartXRef = useRef(0);
  const dragStartScrollLeftRef = useRef(0);
  const activePointerIdRef = useRef<number | null>(null);
  const didDragRef = useRef(false);
  const [isDragging, setIsDragging] = useState(false);
  const [activeSlide, setActiveSlide] = useState(0);

  const count = slides.length;
  const current = Math.min(activeSlide, count - 1);
  const lastSnap = useRef(0);
  const requested = useRef<number | null>(null);
  const active = useRef(0);
  const move = (index: number) => {
    const viewport = viewportRef.current;
    if (!viewport || !lastSnap.current || index < 0 || index >= count) return;
    const target = Math.min(index, lastSnap.current);
    const left = (viewport.scrollWidth - viewport.clientWidth) * target / lastSnap.current;
    requested.current = index;
    if (Math.abs(left - viewport.scrollLeft) < 1) {
      active.current = index;
      setActiveSlide(index);
    }
    viewport.scrollTo({
      left,
      behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
    });
  };

  useLayoutEffect(() => {
    const viewport = viewportRef.current;
    const track = viewport?.querySelector<HTMLElement>('.native-slideshow__track');
    if (!viewport || !track || !count) return;
    const range = track.parentElement!;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const elements = Array.from(track.children) as HTMLElement[];
    const snaps = range.querySelectorAll<HTMLElement>('.native-slideshow__snap');
    let visible = new Set<number>();
    let layout: ReturnType<typeof arrangement>;
    let measuredWidth = 0;
    let stride = 0;
    let selected = -1;
    const paint = () => {
      // Resizing can clamp scrollLeft before ResizeObserver runs. Ignore
      // that scroll event so it cannot replace the selected photo.
      if (!layout || viewport.clientWidth !== measuredWidth) return;
      const { large, last, slots } = layout;
      const raw = stride ? viewport.scrollLeft / stride : 0;
      // Fractional snap offsets can be rounded to device pixels by the browser.
      const position = Math.abs(raw - Math.round(raw)) * stride < 1
        ? Math.max(0, Math.min(last, Math.round(raw))) : Math.max(0, Math.min(last, raw));
      const nearest = Math.round(position);
      if (selected !== nearest) {
        selected = nearest;
        // Several large items can share the last snap. Keep each one
        // addressable with the keyboard and individual desktop dots.
        const target = requested.current;
        active.current = nearest === last && target !== null && target >= last ? target : nearest;
        setActiveSlide(active.current);
      }
      const from = slots[Math.floor(position)];
      const to = slots[Math.ceil(position)];
      const t = position % 1;
      const next = new Set<number>();
      const right = to[to.length - 1];
      // Interpolate only visible masks. Keep the source image at full size.
      for (let i = from[0].index; i <= to[to.length - 1].index; i++) {
        const start = from[i - from[0].index];
        const end = to[i - to[0].index];
        const size = (start?.size ?? -GAP) * (1 - t) + (end?.size ?? -GAP) * t;
        if (size < 1) continue;
        const left = (start?.left ?? right.left + right.size + GAP) * (1 - t) + (end?.left ?? 0) * t;
        const cut = Math.max(0, (large - size) / 2);
        const element = elements[i];
        element.style.transform = `translate3d(${left - cut}px,0,0)`;
        element.style.clipPath = `inset(0 ${cut}px round 28px)`;
        // Pan the photo more slowly than its mask without exposing an edge.
        const pan = reducedMotion.matches ? 0 : Math.sign(position - i) * cut * .3;
        element.style.setProperty('--pan', `${pan}px`);
        element.toggleAttribute('data-large', cut < 1);
        if (element.hidden) element.hidden = false;
        next.add(i);
      }
      for (const i of visible) if (!next.has(i)) elements[i].hidden = true;
      visible = next;
    };
    const resize = () => {
      const width = viewport.clientWidth;
      if (!width || width === measuredWidth) return;
      measuredWidth = width;
      const previous = Math.min(active.current, count - 1);
      layout = arrangement(width, count);
      requested.current = previous;
      selected = -1;
      lastSnap.current = layout.last;
      stride = layout.large + GAP;
      range.style.width = `${width + stride * layout.last}px`;
      track.style.setProperty('--item-width', `${layout.large}px`);
      snaps.forEach((snap, index) => {
        snap.hidden = index > layout.last;
        snap.style.left = `${index * stride}px`;
      });
      visible = new Set(elements.keys());
      viewport.scrollTo({ left: Math.min(previous, layout.last) * stride, behavior: 'instant' });
      paint();
    };
    const observer = new ResizeObserver(resize);
    observer.observe(viewport);
    viewport.addEventListener('scroll', paint, { passive: true });
    reducedMotion.addEventListener('change', paint);
    resize();
    return () => {
      observer.disconnect();
      reducedMotion.removeEventListener('change', paint);
      viewport.removeEventListener('scroll', paint);
    };
  }, [slides, count]);

  if (slides.length === 0) return null;

  const handlePointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    requested.current = null;
    if (event.pointerType !== 'mouse') { didDragRef.current = false; return; }
    if (slides.length <= 1 || event.button !== 0) return;

    dragStartXRef.current = event.clientX;
    dragStartScrollLeftRef.current = event.currentTarget.scrollLeft;
    activePointerIdRef.current = event.pointerId;
    didDragRef.current = false;
  };

  const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (activePointerIdRef.current !== event.pointerId) return;

    const distance = event.clientX - dragStartXRef.current;
    if (!didDragRef.current && Math.abs(distance) < DRAG_THRESHOLD_PX) return;

    if (!didDragRef.current) {
      didDragRef.current = true;
      event.currentTarget.setPointerCapture(event.pointerId);
      setIsDragging(true);
    }

    event.currentTarget.scrollLeft = dragStartScrollLeftRef.current - distance;
  };

  const finishDragging = (event: React.PointerEvent<HTMLDivElement>) => {
    if (activePointerIdRef.current !== event.pointerId) return;

    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    activePointerIdRef.current = null;
    setIsDragging(false);
  };

  const handleClickCapture = (event: React.MouseEvent<HTMLDivElement>) => {
    const element = (event.target as Element).closest<HTMLElement>('[data-slide-index]');
    if ((!didDragRef.current || event.detail === 0) && (!element || element.hasAttribute('data-large') || Number(element.dataset.slideIndex) === current)) return;
    event.preventDefault();
    event.stopPropagation();
    if (!didDragRef.current && element) move(Number(element.dataset.slideIndex));
    didDragRef.current = false;
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      event.currentTarget.querySelector<HTMLImageElement>('[aria-current="true"] img')?.click();
    } else if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      move(current + (event.key === 'ArrowLeft' ? -1 : 1));
    }
  };

  return (
    <div className="native-slideshow">
      <div
        ref={viewportRef}
        className={`native-slideshow__viewport${isDragging ? ' native-slideshow__viewport--dragging' : ''}`}
        tabIndex={0}
        role="region"
        aria-roledescription="carousel"
        aria-label="Image slideshow"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={finishDragging}
        onPointerCancel={finishDragging}
        onClickCapture={handleClickCapture}
        onKeyDown={handleKeyDown}
      >
        <div className="native-slideshow__range">
          {slides.map((_, index) => <span key={index} className="native-slideshow__snap" aria-hidden="true" />)}
          <div className="native-slideshow__track">
            {slides.map((slide, index) => {
              const imageProps = {
                src: slide.src,
                sizes: count === 1 ? 'auto, 100vw' : 'auto, 65vw',
                role: 'button',
                tabIndex: -1,
                'aria-label': slide.alt ? `Expand image: ${slide.alt}` : 'Expand image',
                draggable: false,
                className: 'native-slideshow__img',
                'data-caption': slide.caption,
                'data-full': slide.original || slide.src,
                'data-article-preview': slide.preview,
              };
              return (
                <div
                  key={`${slide.src}-${index}`}
                  className="native-slideshow__slide"
                  data-slide-index={index}
                  aria-current={index === current}
                  role="group"
                  aria-roledescription="slide"
                  aria-label={`Slide ${index + 1} of ${slides.length}`}
                >
                  {slide.srcSet ? (
                    // Prepared variants already have an optimized source set.
                    // eslint-disable-next-line @next/next/no-img-element
                    <img {...imageProps} alt={slide.alt} srcSet={slide.srcSet}
                      width={slide.width} height={slide.height} loading="lazy" decoding="async" />
                  ) : (
                    <Image {...imageProps} alt={slide.alt} width={slide.width || 1200} height={slide.height || 800}
                      unoptimized={slide.src.startsWith('/blog-media/')} />
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
      {count > 1 && <div className="native-slideshow__indicators" role="group" aria-label={`Image ${current + 1} of ${count}`}>
        <button type="button" aria-label="Previous image" disabled={current === 0} onClick={() => move(current - 1)}>
          <ArrowLeft size={18} color="currentColor" />
        </button>
        <div className="native-slideshow__dots">
          {slides.map((_, index) => <button key={index} type="button"
            className="native-slideshow__dot" aria-label={`Show image ${index + 1}`}
            aria-current={index === current} onClick={() => move(index)} />)}
        </div>
        <button type="button" aria-label="Next image" disabled={current === count - 1} onClick={() => move(current + 1)}>
          <ArrowRight size={18} color="currentColor" />
        </button>
      </div>}
      <div className="native-slideshow__caption" aria-live="polite" aria-atomic="true">
        <span className="native-slideshow__status">{current + 1} of {count}. </span>
        {slides[current].caption}
      </div>
    </div>
  );
}
