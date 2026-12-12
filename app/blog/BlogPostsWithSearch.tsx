'use client';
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
  const Group = layout === 'list' ? ItemGroup : 'div';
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
          <button type="button" onClick={() => {setSearchQuery(''); setActiveCategory(null);}}>Clear filters</button>
        </div>}
        {(loading || error) && (
          <p role="status" aria-live="polite">{loading ? 'Loading articles…' : error}</p>
        )}
        {error && <button onClick={retry}>Retry search</button>}
        {filteredPosts.length > 0 ? (
          <div className="section">
            <Group className={layout === 'list' ? 'blog-post-list' : 'list-group blog-post-grid'}>
              {filteredPosts.map((post) => {
                const categories = post.categories
                  ?.map((catSlug: string) => categoryMap[catSlug] || catSlug.replace(/-/g, ' ').replace(/\b\w/g, l => l.toUpperCase()))
                  .filter(Boolean) ?? [];

                if (layout === 'list') return <BlogListRow key={post.id} post={post} categories={categories} />;
                return (
                  <BlogContentCard key={post.id} post={post} categories={categories} preload={initialImageIds.has(post.id)} />
                );
              })}
            </Group>
          </div>
        ) : !loading && !error && (
          <EmptyState label="No Posts Found" description="No articles found. Try different keywords or categories." />
        )}
        {hasMore && !error && <button className="blog-button" onClick={loadMore} disabled={loading}>Load more articles</button>}
      </div>
      <GoToTop />
    </>
  );
}
