'use client';
import { Button } from '../components/ui/Button';
import { ListMotion } from '../components/ui/ListMotion';
import { LinearProgress } from '../components/ui/Controls';
import BlogListRow from './BlogListRow';
import { ItemGroup } from '../components/ui/Rows';
import { BlogContentCard } from '../components/ContentCards';

import { useBlogSearch } from './BlogSearchWrapper';
import EmptyState from '../components/ui/EmptyState';
import GoToTop from '../components/ui/GoToTop';
import { useFlexEffects } from '../components/ThemeProvider';

interface BlogPostsWithSearchProps {
  categoryMap: Record<string, string>;
}

export default function BlogPostsWithSearch({ categoryMap }: BlogPostsWithSearchProps) {
  const { layout, filteredPosts, loading, error, hasMore, loadMore, retry, searchQuery, activeCategory, setSearchQuery, setActiveCategory } = useBlogSearch();
  const Group = layout === 'list' ? ItemGroup : 'div';
  const categoryLabel = activeCategory && (categoryMap[activeCategory] ?? activeCategory);
  const count = filteredPosts.length;
  const flexEffects = useFlexEffects();
  const highlight = flexEffects && !loading ? searchQuery : undefined;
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
              <span key={count} className="blog-result-count">{count}{hasMore && '+'} {count === 1 && !hasMore ? 'article' : 'articles'}</span>
            </>}
          </span>
          <Button emphasis="low" size="compact" onClick={() => {setSearchQuery(''); setActiveCategory(null);}}>Clear filters</Button>
        </div>}
        {loading && <div className="blog-filter-progress"><LinearProgress label="Loading articles" /></div>}
        {error && <p role="status">{error}</p>}
        {error && <Button onClick={retry}>Retry search</Button>}
        {filteredPosts.length > 0 ? (
          <div className="section">
            <Group className={layout === 'list' ? 'blog-post-list' : 'list-group blog-post-grid'}>
              {filteredPosts.map((post, index) => {
                const categories = post.categories
                  ?.map((catSlug: string) => categoryMap[catSlug] || catSlug.replace(/-/g, ' ').replace(/\b\w/g, l => l.toUpperCase()))
                  .filter(Boolean) ?? [];

                return <ListMotion key={post.id} id={post.id}>
                  {layout === 'list'
                    ? <BlogListRow post={post} categories={categories} highlight={highlight} />
                    : <BlogContentCard eager={index === 0} post={post} categories={categories} highlight={highlight} preload={initialImageIds.has(post.id)} />}
                </ListMotion>;
              })}
            </Group>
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
