import { createRoot } from 'react-dom/client';
import { useEffect, useRef } from 'react';
import { CornerSmoothingManager } from '../../../app/components/CornerSmoothingManager';
import NativeSlideshow from '../../../app/blog/NativeSlideshow';
import BlogContent from '../../../app/blog/BlogContent';
import PostSearchBar from '../../../app/blog/PostSearchBar';
import FloatingSearchBar from '../../../app/blog/FloatingSearchBar';
import { BlogSearchProvider } from '../../../app/blog/BlogSearchWrapper';
import { enhanceBlogMedia } from '../../../app/blog/enhanceBlogMedia';

function Fixture() {
  const body = useRef<HTMLDivElement>(null);
  useEffect(() => { if (body.current) return enhanceBlogMedia(body.current).cleanup; }, []);
  if (location.search.includes('wide-gallery')) return <main className="main-content post-reader">
    <div className="body-text">
      <NativeSlideshow slides={Array.from({ length: 6 }, (_, index) => ({
        src: '/images/preview.png', alt: `Photo ${index + 1}`,
      }))} />
    </div>
  </main>;
  if (location.search.includes('lookahead')) return <main className="main-content post-reader">
    <BlogContent content={['near', 'far'].map(name =>
      `<div style="height:4000px"></div><img loading="lazy" width="800" height="400" sizes="auto, 100vw" data-article-preview="UklGRjYAAABXRUJQVlA4ICoAAACwAQCdASoCAAIAAUAmJaACdLoABGaAAP7cUf+drYYgqX/8pX7svSTo8AA=" src="/lookahead/${name}.svg" alt="${name}">`
    ).join('')} />
  </main>;
  if (location.search.includes('long-post')) return <main className="main-content post-reader">
    <div className="post-reading-content">
      <div className="panel settings" style={{ borderRadius: 28, padding: 0 }}>
        <div className="body-text">
          {Array.from({ length: 250 }, (_, i) => <p key={i} style={{ minHeight: 240 }}>Paragraph {i}</p>)}
          <button className="blog-button" style={{ width: 160, height: 60, borderRadius: 12 }}>Read more</button>
        </div>
      </div>
    </div>
    <CornerSmoothingManager enabled />
  </main>;
  return <>
    <main className="main-content">
      <div ref={body} className="body-text">
        <h2>Overview</h2>
        <p>{location.search.includes('hints') ? 'Generative AI is changing how games are made.' : 'Searchable introduction.'}</p>
        <NativeSlideshow slides={[1, 2, 3].map(index => ({ src: '/images/preview.png', alt: `Slide image ${index}` }))} />
        <h2>{location.search.includes('hints') ? 'Market trends' : 'A longer heading for the next section'}</h2>
        <p>Searchable conclusion.</p>
        <BlogContent content={'<figure class="wp-block-image"><img src="/images/preview.png" width="200" height="400" alt="Height capped image"></figure><figure class="wp-block-video"><video width="600" height="315" controls poster="/images/preview.png"></video></figure>'} />
      </div>
      {location.search.includes('index')
        ? <BlogSearchProvider initialPage={{ posts: [], hasMore: false }}><FloatingSearchBar categories={[]} /></BlogSearchProvider>
        : <PostSearchBar />}
    </main>
    <CornerSmoothingManager enabled />
  </>;
}
createRoot(document.getElementById('fixture')!).render(<Fixture />);
