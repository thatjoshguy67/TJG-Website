import { useState } from 'react';
import { createRoot } from 'react-dom/client';
import PostOutline from '../../../app/blog/PostOutline';
import PostActions from '../../../app/blog/PostActions';
import { ThemeProvider } from '../../../app/components/ThemeProvider';
import { normalizeHtmlHeadings } from '../../../lib/headings';

function Fixture() {
  const [combined, setCombined] = useState(true);
  const single = location.search.includes('single');
  if (location.search.includes('long')) {
    const headings = [
      ['democratisation', 'The democratisation of game development', 0],
      ['benefits', 'Where generative AI can be beneficial', 0],
      ['risks', 'What risks and consequences does Generative AI have on the games industry?', 0],
      ['creative', 'Creative homogenisation', 1],
      ['market', 'Market oversaturation and market sustainability', 1],
      ['conclusion', 'Conclusion', 0], ['bibliography', 'Bibliography', 0],
    ] as const;
    return <ThemeProvider seslRedesign><main className="main-content post-reader"><h1>Outline test</h1><article className="body-text portable-text">{headings.map(([id, title, depth]) => { const Tag = depth ? 'h3' : 'h2'; return <section key={id}><Tag id={id} className={depth ? 'content-heading-h2' : 'content-heading-h1'}>{title}</Tag><p style={{ minHeight: 240 }}>Article content.</p></section>; })}</article><PostOutline /><div className="post-search-bar" data-testid="search-material" hidden /><div style={{ height: 800 }} /></main></ThemeProvider>;
  }
  return <ThemeProvider seslRedesign><main className="main-content post-reader">
    <div className="top-app-bar" style={{ position: 'fixed', top: 16, left: 120, right: 80, height: 56, display: 'flex', justifyContent: 'space-between' }}><span>Article</span><PostActions slug="outline-test" postId="post-test-123" /></div>
    <div className="post-hero-card" style={{ height: 100 }}><div className="post-hero-fallback">Post preview</div></div><h1>Outline test</h1><button onClick={() => setCombined(value => !value)}>Toggle combined view</button>
    <div className="post-reading-layout">
    {combined ? <div className="post-reading-content"><article className="body-text portable-text" style={{ width: '100%' }}>
      <h2 id="first" className="content-heading-h1">First section</h2><p style={{ minHeight: 220 }}>An introduction.{location.search.includes('notes') && <sup><a href="#note-1">[1]</a></sup>}</p>
      {location.search.includes('notes') && <section className="article-notes"><ol><li id="note-1">Example note <a href="#cite-1">↩</a></li></ol></section>}
      {!single && <><h3 id="detail" className="content-heading-h2">Detail</h3><p style={{ minHeight: 300 }}>A nested section.</p>
        <figure data-rich-block="dataTable"><h2 className="ui-subheader">Table label</h2><h3 className="content-heading-h2">Embedded label</h3></figure>
        <div hidden><h2 id="hidden" className="content-heading-h1">Hidden heading</h2></div>
        <div dangerouslySetInnerHTML={{ __html: normalizeHtmlHeadings('<h1>Legacy section</h1><p>Existing HTML content.</p>') }} />
        <p style={{ minHeight: 220 }}>More content.</p>
        {Array.from({ length: 18 }, (_, index) => <section key={index}><h2 id={`later-${index}`} className="content-heading-h1">Later section {index}</h2><p style={{ minHeight: 280 }}>Section content.</p></section>)}
      </>}
    </article></div> : <div>Section cards only.</div>}
    <PostOutline />
    </div>
    <div style={{ height: 800 }} />
  </main></ThemeProvider>;
}
createRoot(document.getElementById('fixture')!).render(<Fixture />);
