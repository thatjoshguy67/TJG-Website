'use client';

import { useLayoutEffect, useState, type RefObject } from 'react';

export type AnchoredPlacement = 'bottom-end' | 'bottom-start' | 'top' | 'right' | 'overlap';
export type AnchoredPosition = { left: number; top: number; width: number; height: number; arrow: number; above: boolean };

/** sesl_menu_popup_left/right_margin keeps popups 10px from the viewport edge. */
const EDGE = 10;
const MENU_GAP = 10;
const ROW_MENU_GAP = 16;

export function useAnchoredPosition(open: boolean, anchor: RefObject<HTMLElement | null>, panel: RefObject<HTMLElement | null>, placement: AnchoredPlacement = 'bottom-end') {
  const [position, setPosition] = useState<AnchoredPosition | null>(null);
  useLayoutEffect(() => {
    if (!open) return;
    const update = () => {
      const target = anchor.current;
      const surface = panel.current;
      if (!target || !surface) return;
      const rect = (target.firstElementChild && target.classList.contains('shortcut-popover-anchor') ? target.firstElementChild : target).getBoundingClientRect();
      const viewport = window.visualViewport;
      const vx = viewport?.offsetLeft ?? 0;
      const vy = viewport?.offsetTop ?? 0;
      const vw = viewport?.width ?? innerWidth;
      const vh = viewport?.height ?? innerHeight;
      const overlap = placement === 'overlap';
      const dropdown = overlap || placement === 'bottom-end' || placement === 'bottom-start';
      const menu = dropdown && surface.getAttribute('role') === 'menu';
      const row = menu ? target.closest<HTMLElement>('[data-row-kind="choice"]') : null;
      const gap = overlap ? -rect.height : row ? ROW_MENU_GAP : menu ? MENU_GAP : 4;
      // The pressed toolbar icon shrinks inside its stationary group.
      const group = menu ? row ?? target.closest('.top-app-bar-action-group') : null;
      const bounds = group && group !== target ? group.getBoundingClientRect() : rect;
      const inset = row ? parseFloat(getComputedStyle(row).paddingInlineStart) : 0;
      const spaceBelow = vy + vh - EDGE - bounds.bottom - gap;
      const spaceAbove = bounds.top - gap - vy - EDGE;
      if (menu) {
        if (row && placement === 'bottom-start') {
          const rowWidth = Math.max(0, bounds.width - 2 * inset) + 'px';
          if (surface.style.getPropertyValue('--menu-row-width') !== rowWidth) {
            surface.style.setProperty('--menu-row-width', rowWidth);
          }
        }
        // Let long menus scroll on the roomier side instead of covering the trigger.
        const available = Math.floor(Math.max(0, spaceAbove, spaceBelow)) + 'px';
        if (surface.style.getPropertyValue('--menu-available-height') !== available) {
          surface.style.setProperty('--menu-available-height', available);
        }
      }
      const width = surface.offsetWidth;
      const height = surface.offsetHeight;
      let left = placement === 'right' ? rect.right + 12
        : placement === 'top' ? rect.left + (rect.width - width) / 2
        : overlap ? (getComputedStyle(target).direction === 'rtl' ? rect.right - width : rect.left)
        : placement === 'bottom-start' ? rect.left + inset
        : rect.right - width;
      const above = placement === 'top' || (dropdown && height > spaceBelow && height <= spaceAbove);
      let top = placement === 'right' ? rect.top + (rect.height - height) / 2
        : placement === 'top' ? rect.top - height - 12
        : above ? bounds.top - height - gap : bounds.bottom + gap;
      left = Math.max(vx + EDGE, Math.min(left, vx + vw - width - EDGE));
      top = Math.max(vy + EDGE, Math.min(top, vy + vh - height - EDGE));
      const edge = placement === 'right' ? height : width;
      const arrow = Math.max(27, Math.min(edge - 27, placement === 'right' ? rect.top + rect.height / 2 - top : rect.left + rect.width / 2 - left));
      setPosition(current => current && current.left === left && current.top === top && current.width === width && current.height === height && current.arrow === arrow && current.above === above
        ? current : { left, top, width, height, arrow, above });
    };
    update();
    let frame = 0;
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(() => { frame = 0; update(); });
    };
    const observer = new ResizeObserver(update);
    if (anchor.current) observer.observe(anchor.current);
    if (panel.current) observer.observe(panel.current);
    // An ancestor's entrance transform can move the anchor without resizing it.
    const onAnimationEnd = (event: AnimationEvent) => {
      if (event.target instanceof Element && event.target.contains(anchor.current)) update();
    };
    document.addEventListener('animationend', onAnimationEnd);
    document.addEventListener('animationcancel', onAnimationEnd);
    window.addEventListener('resize', schedule);
    window.addEventListener('scroll', schedule, true);
    window.visualViewport?.addEventListener('resize', schedule);
    window.visualViewport?.addEventListener('scroll', schedule);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      document.removeEventListener('animationend', onAnimationEnd);
      document.removeEventListener('animationcancel', onAnimationEnd);
      window.removeEventListener('resize', schedule);
      window.removeEventListener('scroll', schedule, true);
      window.visualViewport?.removeEventListener('resize', schedule);
      window.visualViewport?.removeEventListener('scroll', schedule);
    };
  }, [open, anchor, panel, placement]);
  return position;
}
