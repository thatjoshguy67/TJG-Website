'use client';

import { useSelectionPanel } from '@thatjoshguy/oneui/composition';
import EmptyState from './EmptyState';
import { searchMatches } from '../SearchMatches';
import { Badge, EditText, ExpandableGroup, Subtabs } from './Controls';
import { SelectionActions, SelectionToolbar } from './Selection';
import { changeList, ListMotion } from './ListMotion';
import { CheckboxRow, ItemGroup } from './Rows';

type Option = { key: string; name: string };

export default function SelectionPanel({ options, label, action, onApply }: {
  options: Option[]; label: string; action: string; onApply: (keys: string[]) => void;
}) {
  const { panel, selection, selected, toggle, press, query, setQuery, tab, setTab, term, visible, clear } = useSelectionPanel(options);

  return <ExpandableGroup label={label} onCollapse={clear}>
    <div className="ui-selection" ref={panel}>
      <EditText type="search" label="Search" value={query} onClear={() => setQuery('')} onChange={event => setQuery(event.target.value)} />
      <Subtabs label={label} value={tab} onChange={next => changeList(() => setTab(next))}
        options={[{ id: 'all', label: 'All' }, { id: 'selected', label: <>Selected <Badge host="tab" count={selected.length} /></> }]}>
        <SelectionToolbar selection={selection} visible={visible.map(option => option.key)} />
        <ItemGroup {...press}>
          {visible.map(option => <ListMotion key={option.key} id={option.key}><CheckboxRow label={<span data-select-key={option.key}>{searchMatches(option.name, term)}</span>}
            checked={selected.includes(option.key)} onChange={checked => toggle([option.key], checked)} /></ListMotion>)}
          {!visible.length && <EmptyState compact label={tab === 'selected' && !selected.length ? 'Nothing selected' : 'No matches'} />}
        </ItemGroup>
      </Subtabs>
      {!!selected.length && <SelectionActions count={selected.length} total={options.length} action={action} clear={clear} apply={() => changeList(() => {
        onApply(selected);
        clear(); setQuery('');
      })} />}
    </div>
  </ExpandableGroup>;
}
