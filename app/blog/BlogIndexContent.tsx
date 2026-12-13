import { ReadingShelf } from './ReadingShelf';
import { fetchBlogPage, fetchBlogCategories } from "../../lib/blog";
import { BlogSearchProvider } from "./BlogSearchWrapper";
import BlogPostsWithSearch from "./BlogPostsWithSearch";
import FloatingSearchBar from "./FloatingSearchBar";
import BlogDynamicHeader from "./BlogDynamicHeader";

export default async function BlogIndexContent() {
  const [categories, result] = await Promise.all([fetchBlogCategories(), fetchBlogPage()]);
  const categoryRank = (slug: string) => {
    if (slug === 'blender') return 0;
    if (/^unit-\d+$/.test(slug)) return 1;
    if (slug === 'final-major-project') return 2;
    if (slug === 'uncategorized') return 4;
    return 3;
  };
  const sortedCategories = categories.toSorted((a, b) =>
    categoryRank(a.slug) - categoryRank(b.slug) || a.name.localeCompare(b.name, 'en', { numeric: true })
  );

  const categoryMapObj = Object.fromEntries(categories.map(cat => [cat.slug, cat.name]));

  return (
    <BlogSearchProvider initialPage={result}>
      <BlogDynamicHeader showLayout />
      <ReadingShelf />
      <BlogPostsWithSearch categoryMap={categoryMapObj} />
      <a className="ui-caption blog-feed" href="/blog/feed.xml">RSS feed</a>
      <FloatingSearchBar categories={sortedCategories} />
    </BlogSearchProvider>
  );
}
