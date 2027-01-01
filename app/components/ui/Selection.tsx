'use client';

import { useRef } from 'react';
import type { useSelection } from '@thatjoshguy/oneui/composition';
import { useKeyboardInset } from './useKeyboardInset';
import { CircularProgress } from './Controls';
import { Button } from './Button';
import { CompoundInput } from './CompoundInput';
import { ActionLabel } from '../FlexTypography';

export { useSelection, useSelectionPress } from '@thatjoshguy/oneui/composition';

export function SelectionToolbar({ selection, visible, appBar = false }: {
  selection: ReturnType<typeof useSelection>; visible: string[]; appBar?: boolean;
}) {
  const { selected, toggle } = selection;
  const all = visible.length > 0 && visible.every(key => selected.includes(key));
  const mixed = !all && visible.some(key => selected.includes(key));
  const controls = <>
    <label data-pressable={appBar ? '' : undefined} className={appBar ? 'top-app-bar-icon top-app-bar-text-action' : 'ui-row-interactive'}>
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
