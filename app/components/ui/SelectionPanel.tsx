'use client';

import { useState } from 'react';
import { Badge, EditText, ExpandableGroup, Subtabs } from './Controls';
import { Button, Chip } from './Button';
import { CheckboxRow, ItemGroup } from './Rows';

type Option = { key: string; name: string };

export default function SelectionPanel({ options, label, action, onApply }: {
  options: Option[]; label: string; action: string; onApply: (keys: string[]) => void;
}) {
  const [selected, setSelected] = useState<string[]>([]);
  const [query, setQuery] = useState('');
  const [tab, setTab] = useState<'all' | 'selected'>('all');
  const current = options.filter(option => selected.includes(option.key));
  const visible = (tab === 'selected' ? current : options)
    .filter(option => option.name.toLowerCase().includes(query.trim().toLowerCase()));
  const all = visible.length > 0 && visible.every(option => selected.includes(option.key));
  function toggle(keys: string[], checked: boolean) {
    setSelected(previous => checked ? Array.from(new Set([...previous, ...keys])) : previous.filter(key => !keys.includes(key)));
  }
  return <ExpandableGroup label={label}>
    <div className="ui-selection">
      <EditText type="search" label="Search" value={query} onChange={event => setQuery(event.target.value)} />
      <Subtabs label={label} value={tab} onChange={setTab}
        options={[{ id: 'all', label: 'All' }, { id: 'selected', label: <>Selected <Badge count={current.length} /></> }]}>
        <Chip kind="filter" disabled={!visible.length} aria-pressed={all}
          onClick={() => toggle(visible.map(option => option.key), !all)}>{all ? 'Deselect all' : 'Select all'}</Chip>
        <ItemGroup>
          {visible.map(option => <CheckboxRow key={option.key} label={option.name}
            checked={selected.includes(option.key)} onChange={checked => toggle([option.key], checked)} />)}
          {!visible.length && <p className="ui-caption" role="status">{tab === 'selected' && !current.length ? 'Nothing selected' : 'No matches'}</p>}
        </ItemGroup>
      </Subtabs>
      <div className="ui-selection-actions">
        <Button emphasis="low" disabled={!current.length} onClick={() => setSelected([])}>Clear</Button>
        <Button emphasis="low" disabled={!current.length} onClick={() => {
          onApply(current.map(option => option.key));
          setSelected([]); setQuery(''); setTab('all');
        }}>{action}</Button>
      </div>
    </div>
  </ExpandableGroup>;
}
