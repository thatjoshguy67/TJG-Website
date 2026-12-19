'use client';

import { useId, useState, type InputHTMLAttributes } from 'react';
import { searchMatches } from '../SearchMatches';
import { SearchIcon } from './SearchIcons';

type Suggestion = { key: string; name: string; description: string };

/** Autocomplete from the already filtered list. Focus and the IME stay on the field. */
export function useSearchSuggestions(query: string, results: Suggestion[], complete: (text: string) => void) {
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
    complete(option.name);
  }
  const inputProps: InputHTMLAttributes<HTMLInputElement> = {
    autoComplete: 'off',
    'aria-autocomplete': 'list',
    'aria-controls': choices.length ? id : undefined,
    'aria-activedescendant': selected ? id + active : undefined,
    onFocus() { setFocused(true); reset(); },
    onBlur() { setFocused(false); },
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
        else setHidden(true);
      }
    },
  };
  const popup = choices.length ? <div id={id} role="listbox" aria-label="Search suggestions"
    className="ui-search-suggestions ui-surface-floating" data-smooth-corners>
    {choices.map((option, index) => <div key={option.key} id={id + index} role="option"
      aria-selected={active === index} onMouseDown={event => event.preventDefault()} onClick={() => choose(option)}>
      <SearchIcon />
      <span><strong>{searchMatches(option.name, query)}</strong><small>{searchMatches(option.description, query)}</small></span>
      <svg aria-hidden="true" width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
        <path d="M15 15 5 5m0 9V5h9" />
      </svg>
    </div>)}
  </div> : undefined;
  return { inputProps, popup };
}
