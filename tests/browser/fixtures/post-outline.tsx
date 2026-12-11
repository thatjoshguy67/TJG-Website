import { useState } from 'react';
import { createRoot } from 'react-dom/client';
import PostOutline from '../../../app/blog/PostOutline';
import PostActions from '../../../app/blog/PostActions';
import { ThemeProvider } from '../../../app/components/ThemeProvider';
import { normalizeHtmlHeadings } from '../../../lib/headings';

function Fixture() {
  const [combined, setCombined] = useState(true);
  const single = location.search.includes('single');
  return <ThemeProvider seslRedesign><main className="main-content post-reader">
    <div className="top-app-bar" style={{ position: 'fixed', top: 16, left: 120, right: 80, height: 56, display: 'flex', justifyContent: 'space-between' }}><span>Article</span><PostActions slug="outline-test" postId="post-test-123" /></div>
    <h1>Outline test</h1><button onClick={() => setCombined(value => !value)}>Toggle combined view</button>
    {combined ? <article className="body-text portable-text" style={{ width: '100%' }}>
      <h2 id="first" className="content-heading-h1">First section</h2><p style={{ minHeight: 220 }}>An introduction.</p>
      {!single && <><h3 id="detail" className="content-heading-h2">Detail</h3><p style={{ minHeight: 300 }}>A nested section.</p>
        <figure data-rich-block="dataTable"><h2 className="ui-subheader">Table label</h2><h3 className="content-heading-h2">Embedded label</h3></figure>
        <div hidden><h2 id="hidden" className="content-heading-h1">Hidden heading</h2></div>
        <div dangerouslySetInnerHTML={{ __html: normalizeHtmlHeadings('<h1>Legacy section</h1><p>Existing HTML content.</p>') }} />
        <p style={{ minHeight: 220 }}>More content.</p>
        {Array.from({ length: 18 }, (_, index) => <section key={index}><h2 id={`later-${index}`} className="content-heading-h1">Later section {index}</h2><p style={{ minHeight: 280 }}>Section content.</p></section>)}
      </>}
    </article> : <div>Section cards only.</div>}
    <PostOutline />
    <div style={{ height: 800 }} />
  </main></ThemeProvider>;
}
createRoot(document.getElementById('fixture')!).render(<Fixture />);
