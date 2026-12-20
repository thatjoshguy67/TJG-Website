'use client';

import { useId, useLayoutEffect, useRef, useState } from 'react';
import { Chip } from './Button';
import { useSesl } from '../ThemeProvider';
import { canAnimateList } from './ListMotion';

/** The first option clears the filter. A selected filter can also be dismissed in place. */
export function ChipGroup<T extends string>({ label, options, value, onChange }: {
  label: string; options: readonly T[]; value: T; onChange: (next: T) => void;
}) {
  const sesl = useSesl();
  const id = useId();
  const row = useRef<HTMLDivElement>(null);
  const previous = useRef(new Map<string, { x: number; y: number; chip: HTMLElement }>());
  const scroll = useRef(0);
  const startHeight = useRef<number | null>(null);
  const signature = JSON.stringify(options);
  const [overflow, setOverflow] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const wrap = overflow && expanded;
  useLayoutEffect(() => {
    const list = row.current!;
    const group = list.parentElement!;
    function measure() {
      const gap = parseFloat(getComputedStyle(list).columnGap);
      const width = Array.from(list.children).filter(el => !el.hasAttribute('inert')).reduce((sum, el) => sum + (el as HTMLElement).offsetWidth + gap, -gap);
      setOverflow(width > group.clientWidth + 1);
    }
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(group);
    for (const child of list.children) observer.observe(child);
    return () => observer.disconnect();
  }, [signature]);

  // Measure only on an option/layout change. Detached buttons are inert while fading out.
  useLayoutEffect(() => {
    const list = row.current!;
    const old = previous.current;
    const chips = Array.from(list.children) as HTMLElement[];
    const next = new Map(chips.map(chip => [chip.dataset.option!, { x: chip.offsetLeft, y: chip.offsetTop, chip }]));
    previous.current = next;
    if (!old.size || !canAnimateList() || !list.animate) return;
    const timing = { duration: 450, easing: 'cubic-bezier(.22,.25,0,1)' };
    const animations: Animation[] = [];
    const ghosts: HTMLElement[] = [];
    for (const [key, { chip, x, y }] of next) {
      const before = old.get(key);
      if (!before) animations.push(chip.animate([{ opacity: 0 }, { opacity: 1 }], timing));
      else if (before.x !== x || before.y !== y) {
        animations.push(chip.animate([{ translate: (before.x-x) + 'px ' + (before.y-y) + 'px' }, { translate: '0 0' }], timing));
      }
    }
    for (const [key, { chip, x, y }] of old) {
      if (next.has(key)) continue;
      const ghost = chip.cloneNode(true) as HTMLElement;
      ghost.inert = true;
      ghost.style.cssText = 'position:absolute;left:' + x + 'px;top:' + y + 'px;pointer-events:none';
      list.appendChild(ghost);
      ghosts.push(ghost);
      const fade = ghost.animate([{ opacity: 1 }, { opacity: 0 }], timing);
      fade.onfinish = () => ghost.remove();
      animations.push(fade);
    }
    return () => {
      animations.forEach(animation => animation.cancel());
      ghosts.forEach(ghost => ghost.remove());
    };
  }, [signature, value, wrap]);

  useLayoutEffect(() => {
    if (wrap) return;
    const list = row.current!;
    if (scroll.current) {
      list.scrollLeft = scroll.current;
      scroll.current = 0;
    }
    const chip = list.querySelector<HTMLElement>('[aria-pressed=true]');
    if (!chip) return;
    const outer = list.getBoundingClientRect();
    const inner = chip.getBoundingClientRect();
    if (inner.left < outer.left || inner.right > outer.right) {
      list.scrollBy({ left: inner.left - outer.left - (outer.width - inner.width) / 2, behavior: 'instant' });
    }
  }, [wrap, value, overflow]);

  // Measure the new layout before paint. Rapid reversals resume at the visible height.
  useLayoutEffect(() => {
    const list = row.current!;
    const height = startHeight.current;
    startHeight.current = null;
    if (height === null || !canAnimateList()) return;
    const motion = list.animate([{ height: height + 'px' }, { height: list.scrollHeight + 'px' }],
      { duration: 450, easing: 'cubic-bezier(.22,.25,0,1)' });
    return () => motion.cancel();
  }, [wrap]);

  function toggle() {
    const list = row.current!;
    if (!wrap) scroll.current = list.scrollLeft;
    startHeight.current = list.getBoundingClientRect().height;
    setExpanded(!wrap);
  }

  return <div className="ui-chip-group" role="group" aria-label={label}>
    <div id={id} ref={row} data-expanded={wrap || undefined}>
      {options.map(option => {
        const selected = value === option;
        const removable = selected && option !== options[0] && sesl;
        return <Chip key={option} data-option={option} kind="filter" aria-pressed={selected}
          onClick={() => onChange(removable ? options[0] : option)}>
          {option}
          {removable && <svg data-icon-motion="close" aria-hidden="true" width="12" height="12" viewBox="0 0 12 12">
            <path d="m2 2 8 8m0-8-8 8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          </svg>}
        </Chip>;
      })}
    </div>
    {overflow && <Chip kind="action" data-hint aria-label={wrap ? 'Collapse filters' : 'Expand filters'}
      aria-controls={id} aria-expanded={wrap} onClick={toggle}>
      <svg data-icon-motion="down" width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
        <path d="m3 6 5 5 5-5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" fill="none" />
      </svg>
    </Chip>}
  </div>;
}
