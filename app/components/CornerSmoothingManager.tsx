"use client";

import { memo, useEffect, useMemo, useState } from 'react';
import { useSmoothCorners, type SmoothCornerOptions } from '@lisse/react';
import { supportsLisseSmoothCorners } from '../utils/cornerSmoothingSupport';

type SmoothTarget = {
  element: HTMLElement;
  corners: SmoothCornerOptions;
  id: number;
  signature: string;
};

const targetIds = new WeakMap<HTMLElement, number>();
const inlineRadiusSignatures = new WeakMap<HTMLElement, string>();
let nextTargetId = 1;

const CHIP_AND_BADGE_SELECTOR = [
  '.playground-chip', '.palette-hex-chip', '.beta-chip', '.badge',
  '.playground-badge', '.keyboard-shortcut-chip', '.post-hero-chip',
  '.floating-search-filter-chip', '.post-search-match-badge',
  '.shop-product-pill', '.blog-card-pill', '.design-project-tag',
].join(', ');

const ADDITIONAL_SURFACE_SELECTOR = [
  '.shop-product-card', '.blog-card-container', '.design-project-card',
  // SESL search plates keep their native capsule so the backdrop stays live.
  ':root:not([data-sesl-redesign]) :is(.floating-search-bar, .post-search-bar)',
  '.post-search-clear', '.post-search-jump',
  '.post-search-results', '.post-search-results button',
  '.floating-search-clear', '.floating-search-filter-btn',
].join(', ');

function inlineRadiusSignature(element: HTMLElement): string {
  return [
    element.style.borderRadius,
    element.style.borderTopLeftRadius,
    element.style.borderTopRightRadius,
    element.style.borderBottomRightRadius,
    element.style.borderBottomLeftRadius,
  ].join('|');
}

function radiusValue(value: string, referenceSize: number): number {
  const parsed = Number.parseFloat(value);
  if (!Number.isFinite(parsed)) return 0;

  const radius = value.endsWith('%') ? (parsed / 100) * referenceSize : parsed;
  return Math.max(0, radius);
}

function radiusFrom(value: string, width: number, height: number): number {
  const [horizontal = '0', vertical = horizontal] = value.trim().split(/\s+/);

  // Lisse uses one radius per corner, while CSS can express elliptical radii.
  // Taking the smaller resolved axis keeps the curve inside the CSS corner box.
  return Math.min(
    radiusValue(horizontal, width),
    radiusValue(vertical, height),
  );
}

function measureCorners(element: HTMLElement): { corners: SmoothCornerOptions | null; minSide: number | null } {
  // Measure the layout box before recoil, hover or entrance transforms.
  const { offsetWidth: width, offsetHeight: height } = element;
  if (!width || !height) return { corners: null, minSide: 0 };
  const styles = window.getComputedStyle(element);
  const topLeft = radiusFrom(styles.borderTopLeftRadius, width, height);
  const topRight = radiusFrom(styles.borderTopRightRadius, width, height);
  const bottomRight = radiusFrom(styles.borderBottomRightRadius, width, height);
  const bottomLeft = radiusFrom(styles.borderBottomLeftRadius, width, height);

  const corner = (radius: number) => ({
    radius,
    curve: 'squircle' as const,
    smoothing: 0.6,
    preserveSmoothing: true,
  });

  // A circle stays round at every size. Other percentages resolve against the box.
  if (styles.borderRadius === '50%') return { corners: null, minSide: Infinity };
  const relative = styles.borderRadius.includes('%');
  if (Math.max(topLeft, topRight, bottomRight, bottomLeft) === 0) {
    return { corners: null, minSide: relative ? null : Infinity };
  }
  if (topLeft === topRight && topLeft === bottomRight && topLeft === bottomLeft) {
    // CSS clamps overlapping radii to a circle or capsule.
    const diameter = topLeft * 2;
    return {
      corners: diameter >= Math.min(width, height) ? null : corner(topLeft),
      minSide: relative ? null : diameter,
    };
  }
  return {
    minSide: relative ? null : 0,
    corners: {
      topLeft: corner(topLeft),
      topRight: corner(topRight),
      bottomRight: corner(bottomRight),
      bottomLeft: corner(bottomLeft),
    },
  };
}

function targetId(element: HTMLElement): number {
  const existing = targetIds.get(element);
  if (existing) return existing;

  const id = nextTargetId;
  nextTargetId += 1;
  targetIds.set(element, id);
  return id;
}

function sameTargets(previous: SmoothTarget[], next: SmoothTarget[]): boolean {
  return previous.length === next.length && previous.every((target, index) => (
    target.element === next[index].element && target.signature === next[index].signature
  ));
}

const SmoothCornerTarget = memo(function SmoothCornerTarget({ target }: { target: SmoothTarget }) {
  const ref = useMemo(() => ({ current: target.element }), [target.element]);

  useSmoothCorners(ref, target.corners, {
    autoEffects: target.element.hasAttribute('data-smooth-effects') || target.element.matches(CHIP_AND_BADGE_SELECTOR),
  });

  return null;
});

export function CornerSmoothingManager({ enabled }: { enabled: boolean }) {
  const [targets, setTargets] = useState<SmoothTarget[]>([]);

  useEffect(() => {
    if (!enabled || !supportsLisseSmoothCorners()) {
      setTargets([]);
      return;
    }

    let frame = 0;
    // The transparent reader panel can span tens of thousands of pixels. Avoid
    // a single resizable clip path over the article while still smoothing its controls.
    const selector = `[data-smooth-corners], .panel:not(.post-reading-content > .panel.settings), .list, .settings-group, .nav-link, .blog-button, .profile-image, ${CHIP_AND_BADGE_SELECTOR}, ${ADDITIONAL_SURFACE_SELECTOR}`;
    const candidates = new Map<HTMLElement, number | null>();
    const known = new Map<HTMLElement, SmoothTarget>();
    const pending = new Set<HTMLElement>();
    // Recoil changes the visual scale, never the shape. Reading its transformed
    // bounds during a press also produces the wrong corner radius.
    const shapeClasses = new WeakMap<HTMLElement, string>();
    const shapeClass = (el: HTMLElement) => el.className.replace(/\bis-pressed\b/g, '').trim();
    const enqueue = (root: Element) => {
      if (root instanceof HTMLElement && root.matches(selector)) pending.add(root);
      root.querySelectorAll<HTMLElement>(selector).forEach(el => pending.add(el));
    };
    const forget = (element: HTMLElement) => {
      sizes.unobserve(element);
      candidates.delete(element);
      known.delete(element);
    };
    const flush = () => {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        for (const el of candidates.keys()) if (!el.isConnected) forget(el);
        for (const element of pending) {
          if (!element.isConnected || !element.matches(selector) || element.closest('[data-no-smooth-corners]')) {
            forget(element);
            continue;
          }
          if (!candidates.has(element)) {
            sizes.observe(element, { box: 'border-box' });
          }
          inlineRadiusSignatures.set(element, inlineRadiusSignature(element));
          shapeClasses.set(element, shapeClass(element));
          const { corners, minSide } = measureCorners(element);
          candidates.set(element, minSide);
          if (!corners) {
            known.delete(element);
            continue;
          }
          const signature = JSON.stringify(corners);
          if (known.get(element)?.signature !== signature) {
            known.set(element, { element, corners, id: targetId(element), signature });
          }
        }
        pending.clear();
        const next = [...known.values()];
        setTargets(previous => sameTargets(previous, next) ? previous : next);
      });
    };
    // Lisse already resizes active paths. Only re-read CSS when a surface
    // crosses the capsule threshold, changes visibility or uses percentages.
    const sizes = new ResizeObserver(entries => {
      for (const { target, borderBoxSize } of entries) {
        if (!(target instanceof HTMLElement)) continue;
        const minSide = candidates.get(target);
        if (minSide === undefined) continue;
        const box = borderBoxSize?.[0];
        if (box && minSide !== null) {
          const side = Math.round(Math.min(box.inlineSize, box.blockSize));
          if ((side > minSide) === known.has(target)) continue;
        }
        pending.add(target);
      }
      if (pending.size) flush();
    });
    enqueue(document.body);
    flush();
    const observer = new MutationObserver(records => {
      let removed = false;
      for (const record of records) {
        if (record.type === 'childList') {
          record.addedNodes.forEach(node => { if (node instanceof Element) enqueue(node); });
          removed ||= Array.from(record.removedNodes).some(node => node instanceof Element);
        } else if (record.attributeName === 'data-no-smooth-corners' && record.target instanceof Element) {
          enqueue(record.target);
        } else if (record.target instanceof HTMLElement && (candidates.has(record.target) ||
          (record.attributeName !== 'style' && record.target.matches(selector)))) {
          const element = record.target;
          if (record.attributeName === 'class' && shapeClasses.get(element) === shapeClass(element)) continue;
          if (record.attributeName === 'style' && inlineRadiusSignatures.get(element) === inlineRadiusSignature(element)) continue;
          pending.add(element);
        }
      }
      if (pending.size || removed) flush();
    });
    observer.observe(document.body, { attributes: true, attributeFilter: ['class', 'style', 'data-smooth-corners', 'data-no-smooth-corners'], childList: true, subtree: true });
    const resize = () => { candidates.forEach((_, el) => pending.add(el)); flush(); };
    window.addEventListener('resize', resize, { passive: true });
    return () => { cancelAnimationFrame(frame); observer.disconnect(); sizes.disconnect(); window.removeEventListener('resize', resize); };

  }, [enabled]);

  return targets.map((target) => (
    <SmoothCornerTarget key={target.id} target={target} />
  ));
}
