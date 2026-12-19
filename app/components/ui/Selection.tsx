'use client';

import { useEffect, useRef, useState, type PointerEvent } from 'react';
import { useKeyboardInset } from './useKeyboardInset';
import { CircularProgress } from './Controls';
import { Button } from './Button';
import { CompoundInput } from './CompoundInput';
import { ActionLabel } from '../FlexTypography';

export function useSelection(eligible: string[]) {
  const [keys, setKeys] = useState<string[]>([]);
  const selected = eligible.filter(key => keys.includes(key));
  function toggle(items: string[], checked: boolean) {
    setKeys(checked ? Array.from(new Set([...selected, ...items])) : selected.filter(key => !items.includes(key)));
  }
  return { selected, toggle, replace: setKeys, clear: () => setKeys([]) };
}

export function SelectionToolbar({ selection, visible, appBar = false }: {
  selection: ReturnType<typeof useSelection>; visible: string[]; appBar?: boolean;
}) {
  const { selected, toggle } = selection;
  const all = visible.length > 0 && visible.every(key => selected.includes(key));
  const mixed = !all && visible.some(key => selected.includes(key));
  const controls = <>
    <label className={appBar ? 'top-app-bar-icon top-app-bar-text-action' : 'ui-row-interactive'}>
      <CompoundInput type="checkbox" checked={all} mixed={mixed} disabled={!visible.length}
        aria-label={all ? 'Deselect all' : 'Select all'} onChange={() => toggle(visible, !all)} />
      {appBar ? <ActionLabel>All</ActionLabel> : 'All'}
    </label>
    <span role="status" className={appBar ? 'top-app-bar-title-text sesl-type-toolbar-title' : undefined}>{selected.length} selected</span>
  </>;
  return appBar ? controls : <div className="ui-selection-toolbar">{controls}</div>;
}

export function SelectionActions({ action, clear, apply, count, total }: {
  count: number; total: number;
  action: string; clear: () => void; apply: () => void;
}) {
  const surface = useRef<HTMLDivElement>(null);
  useKeyboardInset(surface);
  return <div ref={surface} className="ui-selection-actions ui-surface-floating" data-smooth-corners role="group" aria-label="Selection actions">
    <CircularProgress label="Selected items" value={count} max={total} />
    <Button emphasis="low" onClick={clear}>Clear</Button>
    <Button emphasis="low" onClick={apply}>{action}</Button>
  </div>;
}

/** A vertical swipe scrolls. A horizontal action must win before the long
 * press starts range selection. Backtracking restores the original selection. */
export function useSelectionPress(start: (key: string) => void, selection: ReturnType<typeof useSelection>, selecting: boolean,
  swipe?: { label: string; run: (key: string) => void }) {
  const gesture = useRef<{ move: (x: number, y: number) => void; id: number; stop: (finish?: boolean) => void } | null>(null);
  const consumed = useRef(false);
  const anchor = useRef<string | null>(null);
  function rowKey(target: HTMLElement) {
    return target.closest('.ui-row')?.querySelector<HTMLElement>('[data-select-key]')?.dataset.selectKey;
  }
  function keys(list: HTMLElement) {
    return Array.from(list.querySelectorAll<HTMLElement>('[data-select-key]'), row => row.dataset.selectKey!);
  }
  function range(list: HTMLElement, key: string) {
    const visible = keys(list);
    const first = visible.indexOf(anchor.current ?? '');
    const last = visible.indexOf(key);
    if (first < 0 || last < 0) return false;
    selection.toggle(visible.slice(Math.min(first, last), Math.max(first, last) + 1), true);
    return true;
  }
  function cancel() {
    gesture.current?.stop();
    gesture.current = null;
  }
  useEffect(() => cancel, []);
  useEffect(() => { if (!selecting) { cancel(); anchor.current = null; } }, [selecting]);
  function end(event: PointerEvent) {
    if (gesture.current?.id !== event.pointerId) return;
    gesture.current.stop(event.type === 'pointerup');
    gesture.current = null;
  }
  return {
    onKeyDown(event: React.KeyboardEvent<HTMLElement>) {
      if (!selecting || event.defaultPrevented || event.nativeEvent.isComposing) return;
      const list = event.currentTarget;
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'a') {
        event.preventDefault();
        selection.toggle(keys(list), true);
        return;
      }
      const key = rowKey(event.target as HTMLElement);
      if (!key) return;
      if (event.key === ' ' && event.shiftKey && range(list, key)) event.preventDefault();
      if (!['ArrowUp', 'ArrowDown'].includes(event.key)) return;
      event.preventDefault();
      const visible = keys(list);
      const next = visible.indexOf(key) + (event.key === 'ArrowDown' ? 1 : -1);
      if (!visible[next]) return;
      if (event.shiftKey) {
        if (!visible.includes(anchor.current ?? '')) anchor.current = key;
        range(list, visible[next]);
      } else anchor.current = visible[next];
      list.querySelectorAll('[data-select-key]')[next]?.closest('.ui-row')?.querySelector('input')?.focus();
    },
    onPointerDown(event: PointerEvent<HTMLElement>) {
      if (!event.isPrimary || event.button !== 0) return;
      cancel();
      consumed.current = false;
      const mouse = event.pointerType === 'mouse';
      if (mouse && (!selecting || event.shiftKey)) return;
      const target = event.target as HTMLElement;
      const key = mouse ? rowKey(target) : target.closest('.ui-row-content')?.querySelector<HTMLElement>('[data-select-key]')?.dataset.selectKey;
      if (!key) return;
      const { currentTarget: list, pointerId, clientX, clientY } = event;
      const row = !selecting && swipe ? target.closest<HTMLElement>('.ui-row') : null;
      let swiping = false;
      let distance = 0;
      let threshold = 0;
      let direction = 1;
      let y = clientY;
      let frame = 0;
      let last = key;
      const initial = selection.selected;
      const extend = (finish = false) => {
        frame = 0;
        const rows = Array.from(list.querySelectorAll<HTMLElement>('[data-select-key]'));
        const first = rows.findIndex(row => row.dataset.selectKey === key);
        if (first < 0) return;
        // Moving across disabled rows must not select an override beyond the finger.
        let index = first;
        while (index + 1 < rows.length && rows[index + 1].closest('.ui-row')!.getBoundingClientRect().top <= y) index++;
        while (index > 0 && rows[index - 1].closest('.ui-row')!.getBoundingClientRect().bottom >= y) index--;
        const current = rows[index].dataset.selectKey!;
        if (current !== last) {
          last = current;
          const range = rows.slice(Math.min(first, index), Math.max(first, index) + 1);
          selection.replace([...new Set([...initial, ...range.map(row => row.dataset.selectKey!)])]);
        }
        if (finish) return;
        const edge = Math.min(96, innerHeight / 5);
        const dy = y < edge ? y - edge : Math.max(0, y - innerHeight + edge);
        if (!dy) return;
        const before = scrollY;
        window.scrollBy({ top: Math.sign(dy) * Math.ceil(Math.min(16, Math.abs(dy) / 4)), behavior: 'instant' });
        if (scrollY !== before) frame = requestAnimationFrame(() => extend());
      };
      // Touch-action is fixed at pointerdown. Cancel native panning only
      // after activation, including when React replaces the original row.
      const pan = (touch: TouchEvent) => {
        if (touch.touches.length > 1) cancel();
        else if (consumed.current && touch.cancelable) touch.preventDefault();
      };
      target.addEventListener('touchmove', pan, { passive: false });
      function begin() {
        anchor.current = key!;
        consumed.current = true;
        if (event.isTrusted) list.setPointerCapture(pointerId);
        if (selecting) selection.toggle([key!], true);
        else start(key!);
      }
      const timer = mouse ? undefined : setTimeout(begin, 500);
      gesture.current = {
        id: pointerId,
        move(x, nextY) {
          const dx = x - clientX;
          const dy = nextY - clientY;
          if (row && swipe && !consumed.current && Math.abs(dx) > 10 && Math.abs(dx) > 1.5 * Math.abs(dy)) {
            direction = getComputedStyle(row).direction === 'rtl' ? -1 : 1;
            if (dx * direction > 0) return cancel();
            clearTimeout(timer);
            consumed.current = true;
            swiping = true;
            threshold = Math.min(144, row.clientWidth * .35);
            row.dataset.swipe = swipe.label;
            if (event.isTrusted) list.setPointerCapture(pointerId);
          }
          if (swiping && row) {
            distance = Math.min(threshold + 24, Math.max(0, -direction * dx));
            row.style.setProperty('--swipe-distance', distance + 'px');
            row.toggleAttribute('data-armed', distance >= threshold);
            return;
          }
          if (!consumed.current) {
            if (Math.hypot(dx, dy) <= (mouse ? 5 : 10)) return;
            if (!mouse) return cancel();
            begin();
          }
          y = nextY;
          if (!frame) frame = requestAnimationFrame(() => extend());
        },
        stop(finish) {
          clearTimeout(timer);
          cancelAnimationFrame(frame);
          if (finish && frame) extend(true);
          if (swiping && row) {
            delete row.dataset.swipe;
            row.removeAttribute('data-armed');
            row.style.removeProperty('--swipe-distance');
            if (finish && distance >= threshold) swipe?.run(key);
          }
          target.removeEventListener('touchmove', pan);
          if (list.hasPointerCapture(pointerId)) list.releasePointerCapture(pointerId);
        },
      };
    },
    onPointerMove(event: PointerEvent<HTMLElement>) {
      if (gesture.current?.id === event.pointerId) gesture.current.move(event.clientX, event.clientY);
    },
    onPointerUp: end, onPointerCancel: end,
    onLostPointerCapture(event: PointerEvent<HTMLElement>) {
      if (event.target === event.currentTarget) end(event);
    },
    onClickCapture(event: React.MouseEvent<HTMLElement>) {
      if (consumed.current && event.detail !== 0) {
        consumed.current = false;
        event.preventDefault();
        event.stopPropagation();
        return;
      }
      const key = rowKey(event.target as HTMLElement);
      if (!selecting || !key) return;
      if (event.shiftKey && range(event.currentTarget, key)) {
        event.preventDefault();
        event.stopPropagation();
      } else anchor.current = key;
    },
  };
}
