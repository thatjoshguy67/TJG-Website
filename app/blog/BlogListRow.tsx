import BlogThumbnail from '../components/BlogThumbnail';
import type { BlogSummary } from '../../lib/blog';
import { stripHtmlAndDecode } from '../../lib/portableText';
import { NavigationRow } from '../components/ui/Rows';
import { searchMatches } from '../components/SearchMatches';

export default function BlogListRow({ post, categories, highlight }: { post: BlogSummary; categories: string[]; highlight?: string }) {
  const excerpt = stripHtmlAndDecode(post.excerpt.rendered).trim();
  return (
    <NavigationRow
      className="blog-list-row"
      fitLabel
      href={`/blog/${post.slug}`}
      leading={
        <span className="blog-list-thumbnail" data-smooth-corners aria-hidden="true">
          <BlogThumbnail src={post.featuredImageUrl} sizes="(max-width: 580px) clamp(112px, 36vw - 14px, 192px), 192px" />
        </span>
      }
      label={searchMatches(stripHtmlAndDecode(post.title.rendered), highlight)}
      description={
        <>
          {excerpt && <span className="blog-list-excerpt">{searchMatches(excerpt, highlight)}</span>}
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
