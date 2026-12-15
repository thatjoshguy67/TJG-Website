'use client';

import { useEffect, useRef, useState, type PointerEvent } from 'react';
import { useKeyboardInset } from './useKeyboardInset';
import { Button } from './Button';
import { CompoundInput } from './CompoundInput';
import { ActionLabel } from '../FlexTypography';

export function useSelection(eligible: string[]) {
  const [keys, setKeys] = useState<string[]>([]);
  const selected = eligible.filter(key => keys.includes(key));
  function toggle(items: string[], checked: boolean) {
    setKeys(checked ? Array.from(new Set([...selected, ...items])) : selected.filter(key => !items.includes(key)));
  }
  return { selected, toggle, clear: () => setKeys([]) };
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

export function SelectionActions({ action, clear, apply }: {
  action: string; clear: () => void; apply: () => void;
}) {
  const surface = useRef<HTMLDivElement>(null);
  useKeyboardInset(surface);
  return <div ref={surface} className="ui-selection-actions ui-surface-floating" data-smooth-corners role="group" aria-label="Selection actions">
    <Button emphasis="low" onClick={clear}>Clear</Button>
    <Button emphasis="low" onClick={apply}>{action}</Button>
  </div>;
}

/** Only a stationary touch or pen press on row text can start selection. */
export function useSelectionPress(start: (key: string) => void) {
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const origin = useRef({ x: 0, y: 0 });
  const consumed = useRef(false);
  function cancel() { clearTimeout(timer.current); }
  useEffect(() => cancel, []);
  return {
    onPointerDown(event: PointerEvent<HTMLElement>) {
      cancel();
      consumed.current = false;
      if (!event.isPrimary || event.button !== 0 || event.pointerType === 'mouse') return;
      const target = event.target as Element;
      const key = target.closest<HTMLElement>('.ui-row-content')?.querySelector<HTMLElement>('[data-select-key]')?.dataset.selectKey;
      if (!key) return;
      origin.current = { x: event.clientX, y: event.clientY };
      timer.current = setTimeout(() => { consumed.current = true; start(key); }, 500);
    },
    onPointerMove(event: PointerEvent<HTMLElement>) {
      if (Math.hypot(event.clientX - origin.current.x, event.clientY - origin.current.y) > 10) cancel();
    },
    onPointerUp: cancel,
    onPointerCancel: cancel,
    onClickCapture(event: React.MouseEvent) {
      if (!consumed.current || event.detail === 0) return;
      consumed.current = false;
      event.preventDefault();
      event.stopPropagation();
    },
  };
}
