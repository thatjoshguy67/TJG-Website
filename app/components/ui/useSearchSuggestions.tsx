'use client';

import { useId, useState, type InputHTMLAttributes } from 'react';
import { searchMatches } from '../SearchMatches';
import SearchPanel, { SearchResultContent, useRecentSearches, type SearchFilter } from './SearchPanel';
import { SearchIcon } from './SearchIcons';

type Suggestion = { key: string; name: string; description: string };

/** Autocomplete from the already filtered list. Focus and the IME stay on the field. */
export function useSearchSuggestions(query: string, results: Suggestion[], complete: (text: string) => void, scope: string, filters: SearchFilter[]) {
  const history = useRecentSearches(scope);
  const id = useId();
  const [focused, setFocused] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [active, setActive] = useState(-1);
  const choices = focused && !hidden && query.trim() ? results.slice(0, 3) : [];
  const selected = choices[active];
  function reset() {
    setHidden(false);
    setActive(-1);
  }
  function choose(option: Suggestion) {
    setHidden(true);
    history.remember(option.name);
    complete(option.name);
  }
  const inputProps: InputHTMLAttributes<HTMLInputElement> = {
    autoComplete: 'off',
    'aria-autocomplete': 'list',
    'aria-controls': choices.length ? id : undefined,
    'aria-activedescendant': selected ? id + active : undefined,
    onFocus() { history.load(); setFocused(true); reset(); },
    onInput: reset,
    onKeyDown(event) {
      if (!choices.length || event.nativeEvent.isComposing) return;
      if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
        event.preventDefault();
        const i = event.key === 'ArrowDown' ? (active + 1) % choices.length : active <= 0 ? choices.length - 1 : active - 1;
        setActive(i);
        document.getElementById(id + i)?.scrollIntoView({ block: 'nearest' });
      } else if (event.key === 'Enter' || event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        if (event.key === 'Enter' && selected) choose(selected);
        else {
          if (event.key === 'Enter') history.remember(query);
          setHidden(true);
        }
      }
    },
  };
  const popup = choices.length ? <div id={id} role="listbox" aria-label="Search suggestions"
    className="ui-search-suggestions">
    {choices.map((option, index) => <div key={option.key} className="search-result-row" id={id + index} role="option"
      aria-selected={active === index} onMouseDown={event => event.preventDefault()} onClick={() => choose(option)}>
      <SearchResultContent leading={<SearchIcon />} title={searchMatches(option.name, query)}
        detail={searchMatches(option.description, query)} />
    </div>)}
  </div> : undefined;
  return { inputProps, hasActiveFilter: filters.some(filter => filter.selected), onDismiss: () => setFocused(false),
    popup: focused && !hidden && <SearchPanel filters={filters} history={query ? undefined : history}
      recall={term => { reset(); complete(term); }}>{popup}</SearchPanel> };
}
