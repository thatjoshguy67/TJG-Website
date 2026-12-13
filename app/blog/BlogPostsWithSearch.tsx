'use client';
import { Button } from '../components/ui/Button';
import { ListMotion } from '../components/ui/ListMotion';
import { LinearProgress } from '../components/ui/Controls';
import { useMemo, useRef } from 'react';
import { useTheme } from '../components/ThemeProvider';
import FastScroller from '../components/ui/FastScroller';
import BlogThumbnail from '../components/BlogThumbnail';
import type { BlogSummary } from '../../lib/blog';
import { stripHtmlAndDecode } from '../../lib/portableText';
import { ItemGroup, NavigationRow } from '../components/ui/Rows';
import { BlogContentCard } from '../components/ContentCards';

import { useBlogSearch } from './BlogSearchWrapper';
import EmptyState from '../components/ui/EmptyState';
import GoToTop from '../components/ui/GoToTop';

function BlogListRow({ post, categories }: { post: BlogSummary; categories: string[] }) {
  const excerpt = stripHtmlAndDecode(post.excerpt.rendered).trim();
  return (
    <NavigationRow
      className="blog-list-row"
      href={`/blog/${post.slug}`}
      leading={
        <span className="blog-list-thumbnail" data-smooth-corners aria-hidden="true">
          <BlogThumbnail src={post.featuredImageUrl} sizes="(max-width: 580px) clamp(112px, 36vw - 14px, 192px), 192px" />
        </span>
      }
      label={stripHtmlAndDecode(post.title.rendered)}
      description={
        <>
          {excerpt && <span className="blog-list-excerpt">{excerpt}</span>}
          <span className="blog-list-meta">
            <time dateTime={post.date}>
              {new Date(post.date).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })}
            </time>
            {categories.length > 0 && ` · ${categories.join(', ')}`}
          </span>
        </>
      }
    />
  );
}

interface BlogPostsWithSearchProps {
  categoryMap: Record<string, string>;
}

export default function BlogPostsWithSearch({ categoryMap }: BlogPostsWithSearchProps) {
  const { layout, filteredPosts, loading, error, hasMore, loadMore, retry, searchQuery, activeCategory, setSearchQuery, setActiveCategory } = useBlogSearch();
  const { hydrated, seslRedesign } = useTheme();
  const Group = layout === 'list' ? ItemGroup : 'div';
  const list = useRef<HTMLDivElement>(null);
  const months = useMemo(() => {
    if (!seslRedesign || filteredPosts.length < 12) return [];
    const formatter = new Intl.DateTimeFormat('en-GB', { year: 'numeric', month: 'long' });
    return filteredPosts.map(post => {
      const date = new Date(post.date);
      return Number.isFinite(date.getTime()) ? formatter.format(date) : '';
    });
  }, [seslRedesign, filteredPosts]);
  const categoryLabel = activeCategory && (categoryMap[activeCategory] ?? activeCategory);
  const count = filteredPosts.length;
  const initialImageIds = new Set(
    filteredPosts
      .filter((post) => Boolean(post.featuredImageUrl))
      .slice(0, 2)
      .map((post) => post.id)
  );

  return (
    <>
      <div className="blog-posts-slide-wrapper" aria-busy={loading}>
        {(searchQuery || activeCategory) && <div className="blog-filter-summary">
          <span role="status">
            {!loading && !error && <>
              {categoryLabel && `${categoryLabel} · `}
              {count}{hasMore && '+'} {count === 1 && !hasMore ? 'article' : 'articles'}
            </>}
          </span>
          <Button emphasis="low" size="compact" onClick={() => {setSearchQuery(''); setActiveCategory(null);}}>Clear filters</Button>
        </div>}
        {loading && <LinearProgress label="Loading articles" />}
        {error && <p role="status">{error}</p>}
        {error && <Button onClick={retry}>Retry search</Button>}
        {filteredPosts.length > 0 ? (
          <div className="section">
            <Group ref={list} className={layout === 'list' ? 'blog-post-list' : 'list-group blog-post-grid'}>
              {filteredPosts.map((post) => {
                const categories = post.categories
                  ?.map((catSlug: string) => categoryMap[catSlug] || catSlug.replace(/-/g, ' ').replace(/\b\w/g, l => l.toUpperCase()))
                  .filter(Boolean) ?? [];

                return <ListMotion key={post.id} id={post.id}>
                  {layout === 'list'
                    ? <BlogListRow post={post} categories={categories} />
                    : <BlogContentCard post={post} categories={categories} preload={initialImageIds.has(post.id)} />}
                </ListMotion>;
              })}
            </Group>
            {hydrated && months.length > 0 && <FastScroller list={list} labels={months} />}
          </div>
        ) : !loading && !error && (
          <EmptyState label="No Posts Found" description="No articles found. Try different keywords or categories." />
        )}
        {hasMore && !error && <Button onClick={loadMore} disabled={loading}>Load more articles</Button>}
      </div>
      <GoToTop />
    </>
  );
}
