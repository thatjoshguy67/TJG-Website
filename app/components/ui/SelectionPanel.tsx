'use client';

import { useRef, useState } from 'react';
import { Badge, EditText, ExpandableGroup, Subtabs } from './Controls';
import { useOverlayDismiss } from './useOverlayDismiss';
import { SelectionActions, SelectionToolbar, useSelection } from './Selection';
import { changeList, ListMotion } from './ListMotion';
import { CheckboxRow, ItemGroup } from './Rows';

type Option = { key: string; name: string };

export default function SelectionPanel({ options, label, action, onApply }: {
  options: Option[]; label: string; action: string; onApply: (keys: string[]) => void;
}) {
  const panel = useRef<HTMLDivElement>(null);
  const selection = useSelection(options.map(option => option.key));
  const { selected, toggle } = selection;
  const [query, setQuery] = useState('');
  const [tab, setTab] = useState<'all' | 'selected'>('all');
  const visible = options.filter(option => tab !== 'selected' || selected.includes(option.key))
    .filter(option => option.name.toLowerCase().includes(query.trim().toLowerCase()));
  function clear() {
    selection.clear();
    setTab('all');
  }
  useOverlayDismiss(selected.length > 0, panel, () => {
    clear();
    panel.current?.querySelector<HTMLElement>('.ui-selection-toolbar input')?.focus({ preventScroll: true });
  });

  return <ExpandableGroup label={label} onCollapse={clear}>
    <div className="ui-selection" ref={panel}>
      <EditText type="search" label="Search" value={query} onClear={() => setQuery('')} onChange={event => setQuery(event.target.value)} />
      <Subtabs label={label} value={tab} onChange={next => changeList(() => setTab(next))}
        options={[{ id: 'all', label: 'All' }, { id: 'selected', label: <>Selected <Badge count={selected.length} /></> }]}>
        <SelectionToolbar selection={selection} visible={visible.map(option => option.key)} />
        <ItemGroup>
          {visible.map(option => <ListMotion key={option.key} id={option.key}><CheckboxRow label={option.name}
            checked={selected.includes(option.key)} onChange={checked => toggle([option.key], checked)} /></ListMotion>)}
          {!visible.length && <p className="ui-caption" role="status">{tab === 'selected' && !selected.length ? 'Nothing selected' : 'No matches'}</p>}
        </ItemGroup>
      </Subtabs>
      {!!selected.length && <SelectionActions action={action} clear={clear} apply={() => changeList(() => {
        onApply(selected);
        clear(); setQuery('');
      })} />}
    </div>
  </ExpandableGroup>;
}
