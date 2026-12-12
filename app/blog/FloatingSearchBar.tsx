'use client';

import { SearchIcon, SearchClearIcon } from '../components/ui/SearchIcons';
import { Chip } from '../components/ui/Button';
import Menu from '../components/ui/Menu';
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
import { useBlogSearch } from './BlogSearchWrapper';

interface FloatingSearchBarProps {
  categories: Array<{ id: string; slug: string; name: string }>;
}

export default function FloatingSearchBar({ categories }: FloatingSearchBarProps) {
  const { searchQuery, setSearchQuery, activeCategory, setActiveCategory } = useBlogSearch();
  return <BlogSearchControl categories={categories} searchQuery={searchQuery} setSearchQuery={setSearchQuery} activeCategory={activeCategory} setActiveCategory={setActiveCategory} />;
}

interface BlogSearchControlProps extends FloatingSearchBarProps {
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  activeCategory: string | null;
  setActiveCategory: (category: string | null) => void;
  inline?: boolean;
}

export function BlogSearchControl({ categories, searchQuery, setSearchQuery, activeCategory, setActiveCategory, inline = false }: BlogSearchControlProps) {
  const filterRef = useRef<HTMLDivElement>(null);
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
      if (event.defaultPrevented || event.isComposing || event.repeat || event.altKey || event.shiftKey) return;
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
  }, []);

  const activeCategoryName = activeCategory
    ? categories.find(c => c.slug === activeCategory)?.name ?? activeCategory
    : null;

  const handleClear = () => {
    setSearchQuery('');
    inputRef.current?.focus();
  };

  const categoryItems = [{ id: 'all', slug: null, name: 'All' }, ...categories].map(category => ({
    id: category.id, label: category.name, kind: 'radio' as const, checked: activeCategory === category.slug,
    onSelect: () => setActiveCategory(category.slug),
  }));

  return (
    <>
      <div ref={anchorRef} className={`floating-search-anchor${inline ? " floating-search-anchor--inline" : ""}`} data-fab-state={fabState}>
        <div className="floating-search-positioner" ref={filterRef} aria-hidden={fabState === 'closed' || undefined}>
          <div
            className="floating-search-bar"
            onMouseDown={event => {
              // WebKit blurs the input without a relatedTarget when pressing a
              // button. Keep it focused until the click can clear or open the filter.
              if (document.activeElement === inputRef.current && (event.target as Element).closest('button')) {
                event.preventDefault();
              }
            }}
          >
            <SearchIcon className="floating-search-icon" />

            <input
              ref={inputRef}
              type="text"
              className="floating-search-input"
              placeholder={activeCategoryName ? "Search" : "What are you looking for?"}
              aria-label="Search blog"
              aria-keyshortcuts="Meta+k Control+k"
              tabIndex={fabState === 'closed' ? -1 : undefined}
              onFocus={() => setSearchFocused(true)}
              onBlur={event => {
                setSearchFocused(false);
                const next = event.relatedTarget as Element | null;
                if (!searchQuery && !next?.closest('.floating-search-positioner, .ui-menu')) collapse();
              }}
              onKeyDown={event => {
                if (event.key === 'Escape') {
                  event.preventDefault();
                  event.stopPropagation();
                  event.currentTarget.blur();
                  collapse();
                }
              }}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
            <SearchShortcutChip focused={searchFocused} />

            {searchQuery && (
              <button
                className="floating-search-clear"
                onClick={handleClear}
                aria-label="Clear search"
              >
                {sesl ? <SearchClearIcon /> : <svg width="10" height="10" viewBox="0 0 10 10" fill="none">
                  <path d="M1 1L9 9M9 1L1 9" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                </svg>}
              </button>
            )}

            {activeCategoryName ? (
              <div className="floating-search-filter-chip">
                <Menu label="Category filter" items={categoryItems} legacyClassName="floating-search-filter-menu" legacyItemClassName="floating-search-filter-item" trigger={props => <Chip {...props} aria-pressed={true} className="floating-search-filter-chip-label" aria-label="Change category filter">{activeCategoryName}</Chip>} />
                <button
                  className="floating-search-filter-chip-close"
                  onClick={() => setActiveCategory(null)}
                  aria-label="Clear category filter"
                >
                  <svg width="8" height="8" viewBox="0 0 10 10" fill="none">
                    <path d="M1 1L9 9M9 1L1 9" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                  </svg>
                </button>
              </div>
            ) : categories.length > 1 && (
              <Menu label="Category filter" items={categoryItems} legacyClassName="floating-search-filter-menu" legacyItemClassName="floating-search-filter-item" trigger={props => <button {...props} className="floating-search-filter-btn" aria-label="Filter by category">
                <svg fill="none" height="24" viewBox="0 0 24 24" width="24" xmlns="http://www.w3.org/2000/svg"><path d="m11.9932 18.498c.1372.0001.25.1127.25.25-.0001.138-.1124.25-.25.25l-6.2432.002c-.13829 0-.25-.1116-.25-.25 0-.1379.11214-.25.25-.25zm0-6.5019c.1372.0001.25.1126.25.25-.0001.1379-.1124.2499-.25.25l-6.2432.0039c-.13829 0-.25-.1116-.25-.25 0-.1379.11214-.25.25-.25zm-6.2432-6.4961h14c.1379 0 .25.11214.25.25 0 .13842-.1117.25-.25.25h-14c-.13829 0-.25-.11158-.25-.25 0-.13786.11214-.25.25-.25zm11.2656 9.0449-.124-.1416-2.2998-2.6123c-.0325-.0386-.0477-.067-.0547-.084s-.0085-.0281-.0088-.0332c-.0003-.0065.0004-.0114.001-.0136.0003-.0005.004-.006.0117-.0118.0042-.0031.0128-.0099.0303-.0156.018-.0058.051-.0127.1035-.0127h5.1787c.0518 0 .0847.007.1026.0127.0173.0056.027.0115.0312.0147.0082.0061.0117.0127.0117.0127.0006.0021.0014.0075.001.0146-.0003.0048-.0019.0155-.0088.0322-.007.0169-.0219.0454-.0547.084l-2.2988 2.6231-.124.1416v4.6377c-.0002.1367-.1123.249-.2491.249-.1365-.0002-.2488-.1125-.249-.249z" fill="var(--primary)" stroke="var(--primary)"/></svg>
              </button>} />
            )}
          </div>


        </div>
      </div>
    </>
  );
}
