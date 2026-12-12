'use client';

import { SearchIcon, SearchClearIcon } from '../components/ui/SearchIcons';
import { ListFilter } from '@thatjoshguy/oneui-icons';
import type { BlogCategory } from '../../lib/blog';
import { blogSortLabels, type BlogSort } from '../../lib/blogSort';
import ConfirmDialog from '../components/ui/ConfirmDialog';
import { RadioRow } from '../components/ui/Rows';
import { useBlogSearch } from './BlogSearchWrapper';
import { followSearchViewport } from './searchViewport';
import SearchShortcutChip from '../components/SearchShortcutChip';
import './FloatingSearchBar.css';

import { useState, useRef, useEffect, useSyncExternalStore } from 'react';
import { useSesl } from '../components/ThemeProvider';
import { searchFab, useSearchFab } from '../../lib/searchFab';

const MOBILE_QUERY = '(max-width: 699px)';
const subscribeMobile = (onChange: () => void) => { const query = window.matchMedia(MOBILE_QUERY); query.addEventListener('change', onChange); return () => query.removeEventListener('change', onChange); };
/** Matches the plate collapse animation (width spring). */
const FAB_COLLAPSE_MS = 500;

interface FilterProps {
  categories: BlogCategory[];
  activeCategory: string | null;
  sort: BlogSort;
  applyFilters: (category: string | null, order: BlogSort) => void;
}

function BlogFilterDialog({ categories, activeCategory, sort, applyFilters, onClose }: FilterProps & { onClose: () => void }) {
  const [category, setCategory] = useState(activeCategory);
  const [order, setOrder] = useState(sort);

  return (
    <ConfirmDialog title="Filter and sort" onCancel={onClose} onConfirm={() => {
      applyFilters(category, order);
      onClose();
    }}>
      <fieldset className="blog-filter-options">
        <legend>Sort by</legend>
        {(Object.keys(blogSortLabels) as BlogSort[]).map(key => (
          <RadioRow key={key} name="blog-sort" value={key} label={blogSortLabels[key]}
            checked={order === key} onChange={() => setOrder(key)} />
        ))}
      </fieldset>
      {categories.length > 0 && (
        <fieldset className="blog-filter-options">
          <legend>Category</legend>
          <RadioRow name="blog-category" value="" label="All categories"
            checked={category === null} onChange={() => setCategory(null)} />
          {categories.map(({ slug, name }) => (
            <RadioRow key={slug} name="blog-category" value={slug} label={name}
              checked={category === slug} onChange={() => setCategory(slug)} />
          ))}
        </fieldset>
      )}
    </ConfirmDialog>
  );
}

export default function FloatingSearchBar({ categories }: { categories: BlogCategory[] }) {
  const { searchQuery, setSearchQuery, activeCategory, sort, applyFilters } = useBlogSearch();
  return <BlogSearchControl {...{ categories, searchQuery, setSearchQuery, activeCategory, sort, applyFilters }} />;
}

interface BlogSearchControlProps extends FilterProps {
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  inline?: boolean;
}

export function BlogSearchControl({ searchQuery, setSearchQuery, inline = false, ...filters }: BlogSearchControlProps) {
  const { categories, activeCategory, sort, applyFilters } = filters;
  const [editing, setEditing] = useState(false);
  const filterRef = useRef<HTMLButtonElement>(null);
  const anchorRef = useRef<HTMLDivElement>(null);
  const sesl = useSesl();
  const mobile = useSyncExternalStore(subscribeMobile, () => window.matchMedia(MOBILE_QUERY).matches, () => false);
  const fabMode = sesl && !inline && mobile;
  const { open: fabOpen } = useSearchFab();
  const [collapsing, setCollapsing] = useState(false);
  const collapseTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const fabState = !fabMode ? undefined : collapsing ? 'closing' : fabOpen ? 'open' : 'closed';
  const collapse = () => {
    if (!fabMode || !fabOpen || collapsing) return;
    setCollapsing(true);
    searchFab.startClosing();
    collapseTimer.current = setTimeout(() => { setCollapsing(false); searchFab.close(); }, FAB_COLLAPSE_MS);
  };
  useEffect(() => () => clearTimeout(collapseTimer.current), []);
  useEffect(() => {
    const anchor = anchorRef.current;
    if (anchor && !inline) return followSearchViewport(anchor);
  }, [inline]);
  const inputRef = useRef<HTMLInputElement>(null);
  const [searchFocused, setSearchFocused] = useState(false);
  useEffect(() => {
    if (!fabMode) return;
    return searchFab.register(() => inputRef.current?.focus({ preventScroll: true }));
  }, [fabMode]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (editing || event.defaultPrevented || event.isComposing || event.repeat || event.altKey || event.shiftKey) return;
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        if (inputRef.current && document.activeElement === inputRef.current) {
          inputRef.current.blur();
            return;
        }
        inputRef.current?.focus();
        inputRef.current?.select();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [editing]);

  const activeCategoryName = activeCategory
    ? categories.find(c => c.slug === activeCategory)?.name ?? activeCategory
    : null;

  const handleClear = () => {
    setSearchQuery('');
    inputRef.current?.focus();
  };

  const filterLabel = activeCategoryName ? `Filter and sort, ${activeCategoryName}` : 'Filter and sort';
  const hidden = fabState === 'closed' || fabState === 'closing';

  return (
    <>
      <div ref={anchorRef} className={`floating-search-anchor${inline ? " floating-search-anchor--inline" : ""}`} data-fab-state={fabState}>
        <div
          className="floating-search-positioner"
          aria-hidden={hidden || undefined}
          onBlur={event => {
            // Moving between the field, filter button and its dialog keeps the plate open.
            if (!editing && !searchQuery && !event.currentTarget.contains(event.relatedTarget)) collapse();
          }}
          onKeyDown={event => {
            if (event.key !== 'Escape') return;
            event.preventDefault();
            event.stopPropagation();
            if (event.target instanceof HTMLElement) event.target.blur();
            if (searchQuery) collapse();
          }}
        >
          <div
            className="floating-search-bar"
            onMouseDown={event => {
              // WebKit can blur the current control before the button receives its click.
              if (event.currentTarget.contains(document.activeElement) && (event.target as Element).closest('button')) {
                event.preventDefault();
              }
            }}
          >
            <SearchIcon className="floating-search-icon" />

            <input
              ref={inputRef}
              type="text"
              className="floating-search-input"
              placeholder={activeCategoryName ? "Search" : mobile ? "Search blog" : "What are you looking for?"}
              aria-label="Search blog"
              aria-keyshortcuts="Meta+k Control+k"
              tabIndex={hidden ? -1 : undefined}
              onFocus={() => setSearchFocused(true)}
              onBlur={() => setSearchFocused(false)}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
            <SearchShortcutChip focused={searchFocused} />

            {searchQuery && (
              <button
                className="floating-search-clear"
                tabIndex={hidden ? -1 : undefined}
                onClick={handleClear}
                aria-label="Clear search"
              >
                {sesl ? <SearchClearIcon /> : <svg width="10" height="10" viewBox="0 0 10 10" fill="none">
                  <path d="M1 1L9 9M9 1L1 9" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                </svg>}
              </button>
            )}

            <div className={activeCategoryName ? 'floating-search-filter-chip' : 'floating-search-filter'}>
              <button
                ref={filterRef}
                type="button"
                className={activeCategoryName ? 'floating-search-filter-chip-label' : 'floating-search-filter-btn'}
                aria-label={filterLabel}
                aria-haspopup="dialog"
                aria-expanded={editing}
                title={`${filterLabel} · ${blogSortLabels[sort]}`}
                data-sorted={sort !== 'newest' || undefined}
                tabIndex={hidden ? -1 : undefined}
                onClick={event => {
                  event.currentTarget.focus({ preventScroll: true });
                  setEditing(true);
                }}
              >
                {activeCategoryName || <ListFilter size={24} color="currentColor" />}
              </button>
              {activeCategoryName && (
                <button
                  type="button"
                  className="floating-search-filter-chip-close"
                  tabIndex={hidden ? -1 : undefined}
                  onClick={() => {
                    filterRef.current?.focus({ preventScroll: true });
                    applyFilters(null, sort);
                  }}
                  aria-label="Clear category filter"
                >
                  <svg width="8" height="8" viewBox="0 0 10 10" fill="none">
                    <path d="M1 1L9 9M9 1L1 9" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                  </svg>
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
      {editing && <BlogFilterDialog {...filters} onClose={() => setEditing(false)} />}
    </>
  );
}
