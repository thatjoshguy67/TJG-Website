import BlogThumbnail from '../components/BlogThumbnail';
import type { BlogSummary } from '../../lib/blog';
import { stripHtmlAndDecode } from '../../lib/portableText';
import { NavigationRow } from '../components/ui/Rows';

export default function BlogListRow({ post, categories }: { post: BlogSummary; categories: string[] }) {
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
