'use client';

import { ArrowDown2, ArrowUp2, Close, Text, Tag, Education, Brush, GameController, Folder } from '@thatjoshguy/oneui-icons';
import Link from 'next/link';
import BlogThumbnail from '../components/BlogThumbnail';
import SearchPanel, { SearchResultContent, useRecentSearches } from '../components/ui/SearchPanel';
import { searchMatches } from '../components/SearchMatches';
import { stripHtmlAndDecode } from '../../lib/portableText';
import type { BlogCategory } from '../../lib/blog';
import { blogSortLabels, type BlogSort } from '../../lib/blogSort';
import { useBlogSearch } from './BlogSearchWrapper';
import SearchField from '../components/ui/SearchField';
import { useSearchView } from '../components/ui/useSearchView';
import './FloatingSearchBar.css';

import { useEffectEvent, useLayoutEffect, useState } from 'react';

function categoryIcon(slug: string) {
  if (/^unit-\d+$/.test(slug)) return Education;
  if (slug === 'final-major-project') return Folder;
  if (/design|blender|artwork/.test(slug)) return Brush;
  if (/gaming|game/.test(slug)) return GameController;
  return Tag;
}

interface BlogSearchControlProps {
  categories: BlogCategory[];
  activeCategory: string | null;
  sort: BlogSort;
  applyFilters: (category: string | null, order: BlogSort) => void;
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  feed?: Pick<ReturnType<typeof useBlogSearch>, 'filteredPosts' | 'loading' | 'error'>;
  inline?: boolean;
  shortcut?: boolean;
}

const sortOptions = [
  { id: 'newest', icon: ArrowDown2, shortLabel: 'Newest' },
  { id: 'oldest', icon: ArrowUp2, shortLabel: 'Oldest' },
  { id: 'title', icon: Text, shortLabel: 'A–Z' },
] as const;

export default function FloatingSearchBar({ categories }: { categories: BlogCategory[] }) {
  const { searchQuery, setSearchQuery, activeCategory, sort, applyFilters, filteredPosts, loading, error } = useBlogSearch();
  return <BlogSearchControl feed={{ filteredPosts, loading, error }} {...{ categories, searchQuery, setSearchQuery, activeCategory, sort, applyFilters }} />;
}

export function BlogSearchControl({
  searchQuery, setSearchQuery, categories, activeCategory, sort, applyFilters, inline = false, shortcut = true, feed,
}: BlogSearchControlProps) {
  const [focused, setFocused] = useState(false);
  const [active, setActive] = useState(-1);
  const history = useRecentSearches('blog');
  const query = searchQuery.trim().toLocaleLowerCase();
  const filtered = !!activeCategory || sort !== 'newest';
  const searching = !!query || filtered;
  const { anchorRef, inputRef, searchBarRef, fabState, mobile, collapse, onBlur } = useSearchView({
    inline, shortcutEnabled: shortcut, expanded: focused, hasSearch: searching,
    onClose: () => setFocused(false),
  });
  // Filtered matches already appear in the blog grid. Only preview plain text searches.
  const results = focused && !!query && !filtered ? feed : undefined;
  const posts = results && !results.loading && !results.error ? results.filteredPosts.slice(0, 5) : [];
  // Surface matching categories first without losing the ability to narrow
  // a text search to a category whose name doesn't contain the query.
  const chips = categories.map(cat => {
    const matches = !!query && cat.name.toLocaleLowerCase().includes(query);
    return {
      id: cat.slug, label: cat.name, icon: categoryIcon(cat.slug), selected: cat.slug === activeCategory, matches,
      select() {
        setActive(-1);
        if (matches && cat.slug !== activeCategory) setSearchQuery('');
        applyFilters(activeCategory === cat.slug ? null : cat.slug, sort);
      },
    };
  });
  if (query) chips.sort((a, b) => Number(b.matches) - Number(a.matches));
  const sortChips = sortOptions.map(({ id, icon, shortLabel }) => ({
    id, label: blogSortLabels[id], icon, selected: id === sort,
    shortLabel: mobile ? shortLabel : undefined,
    select() {
      setActive(-1);
      applyFilters(activeCategory, id);
    },
  }));
  const categoryChip = chips.find(chip => chip.selected);
  const orderChip = sort !== 'newest' && sortChips.find(chip => chip.selected);
  function removeFilter(kind: 'category' | 'sort') {
    setActive(-1);
    applyFilters(kind === 'category' ? null : activeCategory, kind === 'sort' ? 'newest' : sort);
    if (focused && document.activeElement instanceof HTMLButtonElement) inputRef.current?.focus({ preventScroll: true });
  }

  // A fast typist can focus or edit the field before React attaches its
  // handlers. Restore the panel too, so the filters are immediately usable.
  const adoptInitialInput = useEffectEvent(() => {
    const typed = inputRef.current?.value;
    if (typed && !searchQuery) setSearchQuery(typed);
    if (inputRef.current === document.activeElement) {
      history.load();
      setFocused(true);
    }
  });
  useLayoutEffect(() => { adoptInitialInput(); }, []);

  const hidden = fabState === 'closed' || fabState === 'closing';
  return (
    <div ref={anchorRef} className={`floating-search-anchor${inline ? " floating-search-anchor--inline" : ""}`} data-fab-state={fabState}>
      <div
        className="floating-search-positioner"
        aria-hidden={hidden || undefined}
        onBlur={onBlur}
        onKeyDown={event => {
          if (event.key !== 'Escape' || event.nativeEvent.isComposing) return;
          event.preventDefault();
          event.stopPropagation();
          collapse();
        }}
      >
        {focused && !hidden && <SearchPanel heading="Categories" filters={chips} sortOptions={sortChips}
          history={!feed || searching ? undefined : history} recall={term => {
            setSearchQuery(term); setActive(-1); inputRef.current?.focus({ preventScroll: true });
          }}>
          {results && <div className="search-blog-results" id="blog-search-results" aria-label="Matching posts">
            {results.loading || results.error || !posts.length
              ? <div role="status">{results.error || (results.loading ? 'Searching…' : 'No matching posts')}</div>
              : posts.map((post, i) => <Link key={post.slug} className="search-result-row" id={'blog-search-result-' + i}
                data-active={i === active} href={'/blog/' + post.slug} prefetch={false}
                onClick={() => history.remember(searchQuery)}>
                <SearchResultContent leading={<BlogThumbnail src={post.featuredImageUrl} sizes="48px" loading="eager" />}
                  title={searchMatches(stripHtmlAndDecode(post.title.rendered), query)}
                  detail={post.categories?.map(slug => categories.find(c => c.slug === slug)?.name || slug).join(' · ')} />
              </Link>)}
          </div>}
        </SearchPanel>}
        <div
          ref={searchBarRef}
          className="floating-search-bar"
          onMouseDown={event => {
            // Keep focus stable. Focusing a chip would expand the collapsed bar
            // and move the button away from the pointer before click.
            if ((event.target as Element).closest('button')) {
              event.preventDefault();
            }
          }}
        >
          <SearchField variant="floating" shortcut={shortcut} inputRef={inputRef} hidden={hidden}
            leading={filtered ? <div className="blog-search-filters">
              {categoryChip && <button type="button" tabIndex={hidden ? -1 : undefined}
                aria-label={'Remove category ' + categoryChip.label} onClick={() => removeFilter('category')}>
                <span>{categoryChip.label}</span><Close aria-hidden="true" size={12} color="currentColor" />
              </button>}
              {orderChip && <button type="button" tabIndex={hidden ? -1 : undefined}
                aria-label={'Remove sort ' + orderChip.label} onClick={() => removeFilter('sort')}>
                <span>{orderChip.shortLabel ?? orderChip.label}</span><Close aria-hidden="true" size={12} color="currentColor" />
              </button>}
            </div> : undefined}
            label="Search blog" value={searchQuery} onChange={value => { setActive(-1); setSearchQuery(value); }}
            inputProps={{
              autoComplete: 'off',
              'aria-controls': results ? 'blog-search-results' : undefined,
              'aria-activedescendant': posts[active] ? 'blog-search-result-' + active : undefined,
              onFocus: () => { if (feed) history.load(); setFocused(true); setActive(-1); },
              onKeyDown: event => {
                if (event.nativeEvent.isComposing) return;
                if (event.key === 'Enter') {
                  event.preventDefault();
                  if (posts[active]) document.getElementById('blog-search-result-' + active)?.click();
                  else { history.remember(searchQuery); collapse(); }
                } else if (posts.length && (event.key === 'ArrowDown' || event.key === 'ArrowUp')) {
                  event.preventDefault();
                  const i = event.key === 'ArrowDown' ? (active + 1) % posts.length : active <= 0 ? posts.length - 1 : active - 1;
                  setActive(i);
                  document.getElementById('blog-search-result-' + i)?.scrollIntoView({ block: 'nearest' });
                }
              },
            }}
            placeholder={filtered ? 'Search' : mobile ? 'Search blog' : 'What are you looking for?'} />
        </div>
      </div>
    </div>
  );
}
