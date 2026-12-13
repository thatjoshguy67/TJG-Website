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
  const heightMotion = useRef<Animation | null>(null);
  const [overflow, setOverflow] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const wrap = overflow && expanded;
  useLayoutEffect(() => {
    const list = row.current!;
    const group = list.parentElement!;
    function measure() {
      const gap = parseFloat(getComputedStyle(list).columnGap);
      const width = Array.from(list.children).reduce((sum, el) => sum + (el as HTMLElement).offsetWidth + gap, -gap);
      setOverflow(width > group.clientWidth + 1);
    }
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(group);
    for (const child of list.children) observer.observe(child);
    return () => observer.disconnect();
  }, [options.length]);

  useLayoutEffect(() => {
    if (wrap) return;
    const list = row.current!;
    const chip = list.querySelector<HTMLElement>('[aria-pressed=true]');
    if (!chip) return;
    const outer = list.getBoundingClientRect();
    const inner = chip.getBoundingClientRect();
    if (inner.left < outer.left || inner.right > outer.right) {
      list.scrollBy({ left: inner.left - outer.left - (outer.width - inner.width) / 2, behavior: 'instant' });
    }
  }, [wrap, value, overflow]);

  function toggle() {
    const list = row.current!;
    const before = list.getBoundingClientRect().height;
    heightMotion.current?.cancel();
    setExpanded(!wrap);
    if (!canAnimateList()) return;
    requestAnimationFrame(() => {
      if (!list.isConnected) return;
      const after = list.scrollHeight;
      heightMotion.current = list.animate([{ height: before + 'px' }, { height: after + 'px' }],
        { duration: 300, easing: 'cubic-bezier(.33,0,.2,1)' });
    });
  }

  return <div className="ui-chip-group" role="group" aria-label={label}>
    <div id={id} ref={row} data-expanded={wrap || undefined}>
      {options.map(option => {
        const selected = value === option;
        const removable = selected && option !== options[0] && sesl;
        return <Chip key={option} kind="filter" aria-pressed={selected}
          onClick={() => onChange(removable ? options[0] : option)}>
          {option}
          {removable && <svg aria-hidden="true" width="12" height="12" viewBox="0 0 12 12">
            <path d="m2 2 8 8m0-8-8 8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          </svg>}
        </Chip>;
      })}
    </div>
    {overflow && <Chip kind="action" data-hint aria-label={wrap ? 'Collapse filters' : 'Expand filters'}
      aria-controls={id} aria-expanded={wrap} onClick={toggle}>
      <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
        <path d="m3 6 5 5 5-5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" fill="none" />
      </svg>
    </Chip>}
  </div>;
}
