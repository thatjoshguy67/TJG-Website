'use client';

import { useState, type InputHTMLAttributes, type ReactNode, type RefObject } from 'react';
import { useSesl } from '../ThemeProvider';
import SearchSuggestion from './SearchSuggestion';
import SearchShortcutChip from '../SearchShortcutChip';
import { SearchIcon, SearchClearIcon } from './SearchIcons';

type FieldProps = {
  variant: 'floating' | 'post';
  inputRef: RefObject<HTMLInputElement | null>;
  inputProps?: InputHTMLAttributes<HTMLInputElement>;
  label: string;
  placeholder: string;
  suggestion?: string;
  value: string;
  onChange: (query: string) => void;
  onFocusChange?: (focused: boolean) => void;
  hidden?: boolean;
  opening?: boolean;
  semanticHint?: boolean;
  shortcut?: boolean;
  leading?: ReactNode;
  children?: ReactNode;
};

/** The host owns positioning, dismissal and any result or filter UI. */
export default function SearchField({
  variant, inputRef, inputProps, label, placeholder, suggestion, value, onChange, onFocusChange,
  hidden, opening, semanticHint, leading, children, shortcut = true,
}: FieldProps) {
  const sesl = useSesl();
  const [focused, setFocused] = useState(false);
  const [typed, setTyped] = useState(Boolean(value));
  const post = variant === 'post';
  const complete = post && shortcut && focused && !!suggestion && !value;
  const prefix = variant + '-search-';
  const input = <input data-search-input="" ref={inputRef} type="text" role={post ? 'searchbox' : undefined}
    {...inputProps} className={prefix + 'input'} tabIndex={opening || hidden ? -1 : undefined}
    placeholder={suggestion ?? placeholder} aria-label={label} title={post ? label : undefined}
    aria-keyshortcuts={shortcut ? (suggestion ? 'Meta+k Control+k Tab' : 'Meta+k Control+k') : undefined}
    onKeyDown={event => {
      if (event.key === 'Tab' && suggestion && !event.currentTarget.value && !event.nativeEvent.isComposing
        && !event.shiftKey && !event.ctrlKey && !event.altKey && !event.metaKey) {
        event.preventDefault();
        onChange(suggestion);
        return;
      }
      inputProps?.onKeyDown?.(event);
    }}
    onFocus={event => { setFocused(true); onFocusChange?.(true); inputProps?.onFocus?.(event); }}
    onBlur={event => { setFocused(false); onFocusChange?.(false); inputProps?.onBlur?.(event); }}
    value={value} onChange={event => {
      if (semanticHint && event.target.value) setTyped(true);
      onChange(event.target.value);
    }} />;
  return <>
    {leading ?? <SearchIcon className={prefix + 'icon'} />}
    {post ? <span className="ui-search-editor">
      {sesl && semanticHint && focused && !value && placeholder && <span className="ui-search-hint" data-typed={typed || undefined} aria-hidden="true">
        <span data-text={placeholder}>{placeholder}</span>
      </span>}
      {input}
      {suggestion && !value && <SearchSuggestion text={suggestion} complete={complete} />}
    </span> : input}
    {shortcut && !complete && <SearchShortcutChip focused={focused} />}
    {children}
    {value && <button type="button" data-search-clear="" className={prefix + 'clear'} aria-label="Clear search"
      tabIndex={hidden ? -1 : undefined} onMouseDown={event => event.preventDefault()}
      onClick={() => {
        onChange('');
        inputRef.current?.focus(post ? { preventScroll: true } : undefined);
      }}>
      {sesl ? <SearchClearIcon /> : post
        ? <svg data-icon-motion="close" width="14" height="14" viewBox="0 0 24 24" fill="none"
            stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><path d="M18 6 6 18M6 6l12 12" /></svg>
        : <svg data-icon-motion="close" width="10" height="10" viewBox="0 0 10 10" fill="none">
            <path d="M1 1L9 9M9 1L1 9" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          </svg>}
    </button>}
  </>;
}
