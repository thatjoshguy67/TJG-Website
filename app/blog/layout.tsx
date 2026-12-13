import 'katex/dist/katex.min.css';
import './blog.css';
import { routeMetadata } from '../../lib/routeMetadata';
export async function generateMetadata() { const metadata = await routeMetadata('/blog', 'Blog', 'Articles, development journals and creative projects by Josh Skinner.', false);
  return {...metadata, alternates:{...metadata.alternates, types:{'application/rss+xml':'/blog/feed.xml'}}};
}
export default function Layout({ children }: { children: React.ReactNode }) { return children; }
