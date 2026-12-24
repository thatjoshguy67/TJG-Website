import './blog.css';
import { routeMetadata } from '../../lib/routeMetadata';
import { getBlogEdition, getSiteContext } from '../../lib/siteEdition';

export async function generateMetadata() {
  const [site, edition] = await Promise.all([getSiteContext(), getBlogEdition()]);
  const college = site.edition === 'college';
  const metadata = await routeMetadata('/blog', college ? 'College Blog' : 'Blog',
    college ? 'Game development journals, coursework and creative projects by Josh Skinner.' : 'Articles, design projects and development journals by Josh Skinner.',
    edition !== site.edition);
  return { ...metadata, alternates: { ...metadata.alternates, types: { 'application/rss+xml': '/blog/feed.xml' } } };
}
export default function Layout({ children }: { children: React.ReactNode }) { return children; }
