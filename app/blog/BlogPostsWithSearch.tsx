'use client';
import { BlogContentCard } from '../components/ContentCards';

import { useBlogSearch } from './BlogSearchWrapper';
import EmptyState from '../components/ui/EmptyState';
import GoToTop from '../components/ui/GoToTop';

interface BlogPostsWithSearchProps {
  categoryMap: Record<string, string>;
}

export default function BlogPostsWithSearch({ categoryMap }: BlogPostsWithSearchProps) {
  const { filteredPosts, loading, error, hasMore, loadMore, retry, searchQuery, activeCategory, setSearchQuery, setActiveCategory } = useBlogSearch();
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
          <span role="status">{!loading && !error && `${filteredPosts.length}${hasMore ? '+' : ''} article${filteredPosts.length === 1 && !hasMore ? '' : 's'}`}</span>
          <button type="button" onClick={() => {setSearchQuery(''); setActiveCategory(null);}}>Clear filters</button>
        </div>}
        {(loading || error) && (
          <p role="status" aria-live="polite">{loading ? 'Loading articles…' : error}</p>
        )}
        {error && <button onClick={retry}>Retry search</button>}
        {filteredPosts.length > 0 ? (
          <div className="section">
            <div className="list-group">
              {filteredPosts.map((post) => {
                const categories = post.categories
                  ?.map((catSlug: string) => categoryMap[catSlug] || catSlug.replace(/-/g, ' ').replace(/\b\w/g, l => l.toUpperCase()))
                  .filter(Boolean) ?? [];
                
                return (
                  <BlogContentCard key={post.id} post={post} categories={categories} preload={initialImageIds.has(post.id)} />
                );
              })}
            </div>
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
