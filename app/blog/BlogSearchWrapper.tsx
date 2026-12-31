'use client';
import { useRef, useState, useEffect, useLayoutEffect, createContext, useContext } from 'react';
import type { BlogPage, BlogSummary } from '../../lib/blog';
import type { BlogSort } from '../../lib/blogSort';
import { changeList } from '../components/ui/ListMotion';
import { localPreferences } from '../../lib/browserStorage';

type BlogLayout = 'grid' | 'list';
interface BlogSearchContextType {
  layout: BlogLayout; setLayout: (layout: BlogLayout) => void;
  sort: BlogSort; applyFilters: (category: string | null, sort: BlogSort) => void;
  activeCategory: string | null; setActiveCategory: (category: string | null) => void;
  searchQuery: string; setSearchQuery: (query: string) => void;
  filteredPosts: BlogSummary[]; loading: boolean; error: string | null; hasMore: boolean;
  loadMore: () => void; retry: () => void;
}
const BlogSearchContext = createContext<BlogSearchContextType | null>(null);
export function useBlogSearch() {
  const context = useContext(BlogSearchContext);
  if (!context) throw new Error('useBlogSearch requires BlogSearchProvider');
  return context;
}
export function BlogSearchProvider({ initialPage, children }: { initialPage: BlogPage; children: React.ReactNode }) {
  const [activeCategory, setCategory] = useState<string | null>(null);
  const [sort, setSort] = useState<BlogSort>('newest');
  const [layout, setLayout] = useState<BlogLayout>('grid');
  const [searchQuery, setQuery] = useState('');
  const [page, setPage] = useState(1);
  const [revision, setRevision] = useState(0);
  const [result, setResult] = useState(initialPage);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Associate summaries with this history entry only, so a fresh visit starts clean.
  const resumed = useRef(false);
  useLayoutEffect(() => {
    const saved = window.history.state?.blogIndex;
    if (!saved || saved.path !== location.pathname) {
      if (localPreferences.getItem('blog-layout') === 'list') setLayout('list');
      return;
    }
    // A click during a pending filter request still points at the previous results.
    resumed.current = !saved.needsRefresh;
    setSort(saved.sort ?? 'newest'); setLayout(saved.layout ?? 'grid');
    setQuery(saved.searchQuery); setCategory(saved.activeCategory);
    setPage(saved.page); setResult(saved.result);
    const frame = requestAnimationFrame(() => window.scrollTo({ top:saved.top, behavior:'instant' }));
    return () => cancelAnimationFrame(frame);
  }, []);
  useEffect(() => {
    function remember(event: MouseEvent) {
      if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey ||
          !(event.target instanceof Element) || !event.target.closest('.blog-posts-slide-wrapper a[href], .search-blog-results a[href]')) return;
      const unsettled = loading || !!error;
      const blogIndex = {
        path: location.pathname, searchQuery, activeCategory, sort, layout, result, top: window.scrollY,
        // Only cache completed pages. A pending first page belongs to a new query.
        page: unsettled && page > 1 ? page - 1 : page,
        needsRefresh: unsettled && page === 1,
      };
      try { history.replaceState({...history.state, blogIndex}, ''); } catch { /* Page remains navigable when storage is full. */ }
    }
    document.addEventListener('click', remember, true);
    return () => document.removeEventListener('click', remember, true);
  }, [activeCategory, searchQuery, sort, layout, page, result, loading, error]);
  useEffect(() => {
    if (resumed.current) return;
    if (page === 1 && !searchQuery.trim() && !activeCategory && sort === 'newest' && revision === 0) {
      setResult(initialPage);
      setError(null);
      setLoading(false);
      return;
    }
    const controller = new AbortController();
    setLoading(true); setError(null);
    const timer = setTimeout(async () => {
      try {
        const query = new URLSearchParams({ page: String(page), q: searchQuery.trim() });
        if (activeCategory) query.set('category', activeCategory);
        if (sort !== 'newest') query.set('sort', sort);
        const response = await fetch(`/api/blog/posts?${query}`, { signal: controller.signal });
        if (!response.ok) throw new Error('Search is temporarily unavailable. Please retry.');
        const next: BlogPage = await response.json();
        if (controller.signal.aborted) return;
        // Only explicit grid/list switches take view-transition snapshots.
        // A result swap must stay behind the live floating search controls.
        setResult(previous => {
          if (page === 1) return next;
          const posts = new Map(previous.posts.map(post => [post.slug, post]));
          for (const post of next.posts) if (!posts.has(post.slug)) posts.set(post.slug, post);
          return { ...next, posts: [...posts.values()] };
        });
        setLoading(false);
      } catch {
        if (!controller.signal.aborted) {
          setError('Search is temporarily unavailable. Please retry.');
          setLoading(false);
        }
      }
    }, page === 1 && searchQuery.trim() ? 250 : 0);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [searchQuery, activeCategory, sort, page, revision, initialPage]);
  const applyFilters = (category: string | null, order: BlogSort) => {
    if (category === activeCategory && order === sort) return;
    resumed.current = false;
    setCategory(category); setSort(order); setPage(1);
  };
  return <BlogSearchContext.Provider value={{ activeCategory, searchQuery, sort, applyFilters, layout,
    setLayout: value => { changeList(() => setLayout(value)); localPreferences.setItem('blog-layout', value); },
    setActiveCategory: value => applyFilters(value, sort),
    setSearchQuery: value => { resumed.current = false; setQuery(value.slice(0, 200)); setPage(1); },
    filteredPosts: result.posts, hasMore: result.hasMore, loading, error,
    loadMore: () => { resumed.current = false; setPage(p => p + 1); }, retry: () => setRevision(r => r + 1),
  }}>{children}</BlogSearchContext.Provider>;
}
