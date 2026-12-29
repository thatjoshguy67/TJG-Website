import { ArrowRight } from '@thatjoshguy/oneui-icons';
import ReadingLinksNav from './ReadingLinksNav';
import BlogListRow from './BlogListRow';
import { ItemSection, NavigationRow, InformationRow } from '../components/ui/Rows';
import { getBlogEdition } from '../../lib/siteEdition';
import { getBlogContentSource, type BlogPost } from '../../lib/blog';
import { readingLinks } from '../../lib/sanity';

export default async function ReadingLinks({ post }: { post: BlogPost }) {
  if ((await getBlogContentSource()) !== 'sanity') return null;
  const links = await readingLinks(post, await getBlogEdition()).catch(() => null);
  if (!links) return null;
  const { parts, related } = links;
  const index = parts.findIndex((p) => p.slug === post.slug);
  if (index < 0 && !related.length) return null;
  return (
    <ReadingLinksNav>
      {index >= 0 && (
        <>
        {parts.length>1 && <div className="series-neighbours">
          {[index-1,index+1].map(i=>parts[i] && <a rel={i<index?"prev":"next"} key={parts[i].slug} href={'/blog/'+parts[i].slug}>
            <span>{i<index?'Previous part':'Next part'} <ArrowRight data-icon-motion="next" aria-hidden="true" color="currentColor" size={16}/></span>
            <strong>{parts[i].title}</strong>
          </a>)}
        </div>}
        <details>
          <summary>
            <ArrowRight data-icon-motion="next" size={18} color="currentColor" aria-hidden="true" />
            <span>{post.series} · {index + 1} of {parts.length}</span>
          </summary>
          <ItemSection>
            {parts.map((item, i) =>
              i === index ? (
                <InformationRow
                  key={item.slug}
                  label={item.title}
                  description="You’re reading this"
                  aria-current="page"
                />
              ) : (
                <NavigationRow
                  key={item.slug}
                  href={'/blog/' + item.slug}
                  label={item.title}
                  description={i === index + 1 ? 'Next part' : i === index - 1 ? 'Previous part' : undefined}
                />
              ),
            )}
          </ItemSection>
        </details>
        </>
      )}
      {related.length > 0 && (
        <ItemSection title="Related articles" className="blog-post-list">
          {related.map(({ post, categories }) => (
            <BlogListRow key={post.id} post={post} categories={categories} />
          ))}
        </ItemSection>
      )}
    </ReadingLinksNav>
  );
}
