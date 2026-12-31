'use client';

import { ArrowRight, Close } from '@thatjoshguy/oneui-icons';
import { Fragment, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { localPreferences } from '../../../lib/browserStorage';
import './SearchPanel.css';

function recentTerms(key: string): string[] {
  try {
    const saved = JSON.parse(localPreferences.getItem(key) || '[]');
    return Array.isArray(saved) ? saved.filter(term => typeof term === 'string' && term.trim()).slice(0, 5) : [];
  } catch { return []; }
}

// Only explicit searches belong in history. Never record individual keystrokes.
export function useRecentSearches(scope: string) {
  const key = 'recent-searches:' + scope;
  const [terms, setTerms] = useState<string[]>([]);
  function update(value: string, remove = false) {
    const term = value.trim().slice(0, 200);
    if (!term) return;
    const rest = recentTerms(key).filter(item => item.toLocaleLowerCase() !== term.toLocaleLowerCase());
    const next = remove ? rest : [term, ...rest].slice(0, 5);
    if (next.length) localPreferences.setItem(key, JSON.stringify(next));
    else localPreferences.removeItem(key);
    setTerms(next);
  }
  return { terms, load: () => setTerms(recentTerms(key)), remember: update, remove: (term: string) => update(term, true) };
}

export type SearchFilter = { id: string; label: string; shortLabel?: string; icon?: typeof Close; selected: boolean; select: () => void };

export function SearchResultContent({ leading, title, detail }: {
  leading: ReactNode;
  title: ReactNode;
  detail?: ReactNode;
}) {
  return <>
    <span className="search-result-visual" aria-hidden="true">{leading}</span>
    <span className="search-result-copy">
      <strong>{title}</strong>
      {detail && <small>{detail}</small>}
    </span>
    <ArrowRight size={16} color="currentColor" aria-hidden="true" />
  </>;
}

function watchOverflow(el: HTMLElement, axis: 'horizontal' | 'vertical') {
  const horizontal = axis === 'horizontal';
  const rtl = horizontal && getComputedStyle(el).direction === 'rtl';
  const before = horizontal ? 'data-more-left' : 'data-more-top';
  const after = horizontal ? 'data-more-right' : 'data-more-bottom';
  function update() {
    const start = horizontal ? Math.abs(el.scrollLeft) : el.scrollTop;
    const end = (horizontal ? el.scrollWidth - el.clientWidth : el.scrollHeight - el.clientHeight) - start;
    el.toggleAttribute(before, (rtl ? end : start) > 1);
    el.toggleAttribute(after, (rtl ? start : end) > 1);
  }
  update();
  const observer = new ResizeObserver(update);
  observer.observe(el);
  for (const child of el.children) observer.observe(child);
  el.addEventListener('scroll', update, { passive: true });
  return () => { observer.disconnect(); el.removeEventListener('scroll', update); };
}

// Keep the chip clear of both fade masks without moving the page behind it.
function revealChip(chip: Element) {
  const strip = chip.parentElement;
  if (!strip || strip.scrollWidth <= strip.clientWidth) return;
  const bounds = strip.getBoundingClientRect();
  const rect = chip.getBoundingClientRect();
  if (rect.left < bounds.left + 28) strip.scrollLeft += rect.left - bounds.left - 28;
  else if (rect.right > bounds.right - 28) strip.scrollLeft += rect.right - bounds.right + 28;
}

function ChipRow({ children, selected = -1 }: { children: ReactNode; selected?: number }) {
  const row = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const chip = row.current?.children[selected];
    if (!chip) return;
    // The parent aligns the panel to the content column after this effect.
    const frame = requestAnimationFrame(() => revealChip(chip));
    return () => cancelAnimationFrame(frame);
  }, [selected]);
  useLayoutEffect(() => watchOverflow(row.current!, 'horizontal'), [children]);
  return <div ref={row} className="search-panel-chips">{children}</div>;
}

function FilterGroup({ heading, filters, shortcuts, offset = 0 }: {
  heading: string; filters: SearchFilter[]; shortcuts: boolean; offset?: number;
}) {
  if (!filters.length) return null;
  return <div role="group" aria-label={heading}>
    <div className="search-panel-title">{heading}</div>
    <ChipRow selected={filters.findIndex(item => item.selected)}>
      {filters.map((item, index) => {
        const key = shortcuts && offset + index < 9 ? String(offset + index + 1) : undefined;
        return <button key={item.id} type="button" aria-pressed={item.selected} aria-label={item.label}
          data-filter-key={key} aria-keyshortcuts={key && `Alt+${key}`}
          title={key && `${item.label} (⌥${key} / Alt+${key})`} onClick={item.select}>
          {item.icon && <item.icon size={14} color="currentColor" aria-hidden="true" />}
          {key && <kbd aria-hidden="true">{key}</kbd>}
          <span>{item.shortLabel ?? item.label}</span>
        </button>;
      })}
    </ChipRow>
  </div>;
}

export default function SearchPanel({ filters = [], heading = 'Filters', sortOptions = [], shortcuts = true, history, recall, children }: {
  filters?: SearchFilter[];
  heading?: string;
  sortOptions?: SearchFilter[];
  shortcuts?: boolean;
  history?: ReturnType<typeof useRecentSearches>;
  recall: (term: string) => void;
  children?: ReactNode;
}) {
  const recent = history?.terms.length ? history : null;
  const panel = useRef<HTMLDivElement>(null);
  const content = useRef<HTMLDivElement>(null);
  const visible = !!(sortOptions.length || filters.length || recent || children);
  const selection = JSON.stringify([...filters, ...sortOptions].filter(item => item.selected).map(item => item.id));

  // The field and the panel are siblings. Keep number keys local to their
  // shared host so a closed search never intercepts browser shortcuts.
  useLayoutEffect(() => {
    const root = panel.current;
    const host = root?.parentElement;
    if (!root || !host || !shortcuts) return;
    const hide = () => root.removeAttribute('data-show-shortcuts');
    const keydown = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.isComposing || !event.altKey || event.shiftKey ||
          event.metaKey || event.ctrlKey || event.getModifierState('AltGraph')) return;
      root.setAttribute('data-show-shortcuts', '');
      // On macOS Option can turn event.key into a symbol, e.g. Option+1 is ¡.
      const digit = /^Digit([1-9])$/.exec(event.code)?.[1] ?? (/^[1-9]$/.test(event.key) ? event.key : undefined);
      if (!digit) return;
      const button = root.querySelector<HTMLButtonElement>(`[data-filter-key="${digit}"]`);
      if (!button) return;
      event.preventDefault();
      if (event.repeat) return;
      button.click();
      requestAnimationFrame(() => revealChip(button));
    };
    const keyup = (event: KeyboardEvent) => {
      if (!event.altKey) hide();
    };
    host.addEventListener('keydown', keydown);
    window.addEventListener('keyup', keyup);
    window.addEventListener('blur', hide);
    return () => {
      host.removeEventListener('keydown', keydown);
      window.removeEventListener('keyup', keyup);
      window.removeEventListener('blur', hide);
    };
  }, [shortcuts, visible]);

  useLayoutEffect(() => {
    const results = content.current?.querySelector<HTMLElement>('.post-search-results, .search-blog-results, .ui-search-suggestions');
    if (results) return watchOverflow(results, 'vertical');
  }, [children, selection]);

  // Measure the natural stack, not the animating viewport. Late results and
  // rapid filter changes can then retarget the same height transition.
  useLayoutEffect(() => {
    const stack = content.current;
    const viewport = stack?.parentElement;
    if (!stack || !viewport) return;
    const observer = new ResizeObserver(([entry]) => {
      viewport.style.height = entry.contentRect.height + 'px';
    });
    observer.observe(stack);
    return () => observer.disconnect();
  }, [visible]);

  useLayoutEffect(() => {
    const anchor = panel.current?.closest<HTMLElement>('.post-search-anchor,.floating-search-anchor');
    const main = anchor?.closest('.main-content');
    const column = main?.querySelector<HTMLElement>('.post-reading-content,.blog-posts-slide-wrapper');
    if (!anchor || !main || !column || anchor.dataset.searchLayout === 'screen') return;
    // Both layouts can change width independently of the window as the
    // outline appears or the rail changes. No per-scroll measurements.
    const align = () => {
      const { left, width } = column.getBoundingClientRect();
      anchor.style.setProperty('--search-left', left + 'px');
      anchor.style.setProperty('--search-width', width + 'px');
    };
    anchor.dataset.contentAligned = "true";
    align();
    const observer = new ResizeObserver(align);
    observer.observe(column);
    observer.observe(main);
    // The sidebar can keep growing after the text reaches its width cap,
    // shifting the centred grid without resizing either the text or the page.
    const grid = column.closest('.post-reading-layout');
    if (grid) observer.observe(grid);
    window.addEventListener('resize', align);
    return () => {
      observer.disconnect();
      delete anchor.dataset.contentAligned;
      window.removeEventListener('resize', align);
      anchor.style.removeProperty('--search-left');
      anchor.style.removeProperty('--search-width');
    };
  }, [visible]);
  if (!visible) return null;
  return <div ref={panel} className="search-panel" onMouseDown={event => event.preventDefault()}>
    <div className="search-panel-window">
      <div className="search-panel-content" ref={content} onLoadCapture={event => {
        if (event.target instanceof HTMLImageElement) event.target.dataset.ready = 'true';
      }}>
        <FilterGroup heading={heading} filters={filters} shortcuts={shortcuts} />
        <FilterGroup heading="Sort by" filters={sortOptions} shortcuts={shortcuts} offset={filters.length} />
        {recent && <div role="group" aria-label="Recently searched">
          <div className="search-panel-title">Recently searched</div>
          <ChipRow>
            {recent.terms.map(term => <div key={term} className="search-recent">
              <button type="button" onClick={() => recall(term)}><span>{term}</span></button>
              <button type="button" aria-label={'Remove ' + term} onClick={() => recent.remove(term)}>
                <Close aria-hidden="true" size={10} color="currentColor" />
              </button>
            </div>)}
          </ChipRow>
        </div>}
        <Fragment key={selection}>{children}</Fragment>
      </div>
    </div>
  </div>;
}
