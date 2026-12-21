'use client';

import { useCallback, useEffect, useLayoutEffect, useRef, type HTMLAttributes, type RefObject } from 'react';
import { useFlexEffects } from './ThemeProvider';

const plates = '.mobile-nav-tabs, .top-app-bar-title, .post-search-bar, .floating-search-bar';
const artwork = 'img, video, .post-hero-text, .story-card, .design-project-card, .blog-card-background, .shop-product-card';

/** Reserve the resting label's width so the toolbar doesn't move during a press. */
export function ActionLabel({ children }: { children: string }) {
  const flexEffects = useFlexEffects();
  if (!flexEffects) return children;
  return <span className="flex-action-label" data-rest={children}><span>{children}</span></span>;
}

// Compare real lines, including text hidden by a two-line clamp. Shrink only
// when it saves a line or avoids clipping.
function fitTitles(elements: HTMLElement[]) {
  const items = elements.map(el => ({ el, best: Infinity, width: 105 }));
  let candidates = items;
  for (const width of [105, 100, 97, 94, 90]) {
    if (!candidates.length) break;
    // Batch writes before reads so each step costs one layout for all cards.
    for (const { el } of candidates) {
      if (width === 105) el.style.removeProperty('--fit-width');
      else el.style.setProperty('--fit-width', String(width));
    }
    candidates = candidates.filter(item => {
      const { el } = item;
      if (!el.clientWidth) return false;
      const clipped = el.scrollWidth > el.clientWidth + 1;
      const height = el.scrollHeight;
      if (clipped || height < item.best) {
        item.best = clipped ? Infinity : height;
        item.width = width;
      }
      return clipped || height > parseFloat(getComputedStyle(el).lineHeight) + 1;
    });
  }
  for (const { el, width } of items) {
    if (width === 105) el.style.removeProperty('--fit-width');
    else el.style.setProperty('--fit-width', String(width));
  }
}

// The controls are translucent. Hit-test the content under the centre of
// each visible plate without reading pixels or downloading a second image.
function updateGlass() {
  const changes = Array.from(document.querySelectorAll<HTMLElement>(plates), plate => {
    const box = plate.getBoundingClientRect();
    const busy = box.width > 0 && box.height > 0 && document
      .elementsFromPoint(box.left + box.width / 2, box.top + box.height / 2)
      .some(el => !plate.contains(el) && el.closest(artwork));
    return { plate, busy };
  });
  for (const { plate, busy } of changes) plate.toggleAttribute('data-over-artwork', busy);
}

// Register after hydration, including inside streamed Suspense boundaries.
// A shared queue batches the visible page's measurements into a single frame.
const pending = new Set<HTMLElement>();
let fitFrame = 0;
function enqueue(el: HTMLElement) {
  pending.add(el);
  if (!fitFrame) fitFrame = requestAnimationFrame(() => {
    fitFrame = 0;
    fitTitles([...pending].filter(item => item.isConnected));
    pending.clear();
  });
}

// Multiple titles may share a parent. Keep one subscription until its last
// title leaves, including when streamed content mounts after hydration.
const groups = new Map<Element, { width: number; titles: Set<HTMLElement> }>();
let resize: ResizeObserver | undefined;
function refreshFonts() {
  groups.forEach(group => group.titles.forEach(enqueue));
}

function observeTitle(el: HTMLElement, parent: HTMLElement) {
  if (!resize) {
    resize = new ResizeObserver(entries => {
      for (const entry of entries) {
        const group = groups.get(entry.target);
        if (!group || group.width === entry.contentRect.width) continue;
        group.width = entry.contentRect.width;
        group.titles.forEach(enqueue);
      }
    });
    document.fonts.addEventListener('loadingdone', refreshFonts);
  }
  const group = groups.get(parent) ?? { width: -1, titles: new Set<HTMLElement>() };
  if (!groups.has(parent)) {
    groups.set(parent, group);
    resize.observe(parent);
  }
  group.titles.add(el);
  return () => {
    pending.delete(el);
    el.style.removeProperty('--fit-width');
    group.titles.delete(el);
    if (!group.titles.size) {
      resize?.unobserve(parent);
      groups.delete(parent);
    }
    if (!groups.size) {
      resize?.disconnect();
      resize = undefined;
      document.fonts.removeEventListener('loadingdone', refreshFonts);
    }
  };
}

type TitleProps = HTMLAttributes<HTMLElement> & {
  as: 'h1' | 'h2' | 'h3' | 'div' | 'span';
  ref?: RefObject<HTMLElement | null>;
};

export function FitTitle({ as: Tag, ref, ...props }: TitleProps) {
  const flexEffects = useFlexEffects();
  const local = useRef<HTMLElement>(null);
  const target = ref ?? local;
  const attach = useCallback((el: HTMLElement | null) => { target.current = el; }, [target]);
  useLayoutEffect(() => {
    const el = target.current;
    if (!flexEffects || !el?.parentElement) return;
    return observeTitle(el, el.parentElement);
  }, [flexEffects, target, Tag]);
  useLayoutEffect(() => {
    if (flexEffects && target.current) enqueue(target.current);
  }, [flexEffects, target, Tag, props.children]);
  return <Tag {...props} ref={attach} />;
}

export default function FlexTypography() {
  useEffect(() => {
    let timer = 0;
    const schedule = () => {
      if (!timer) timer = window.setTimeout(() => {
        timer = 0;
        updateGlass();
      }, 80);
    };
    const observer = new MutationObserver(records => {
      if (records.some(record => Array.from(record.addedNodes).some(node =>
        node instanceof HTMLElement && (node.matches(plates) || node.querySelector(plates))))) schedule();
    });
    observer.observe(document.body, { subtree: true, childList: true });
    schedule();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    document.addEventListener('load', schedule, true);
    return () => {
      observer.disconnect();
      clearTimeout(timer);
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      document.removeEventListener('load', schedule, true);
      document.querySelectorAll('[data-over-artwork]').forEach(el => el.removeAttribute('data-over-artwork'));
    };
  }, []);
  return null;
}
