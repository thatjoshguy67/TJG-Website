import { useState } from 'react';
import { createRoot } from 'react-dom/client';
import { ArticlePreview } from '../../../lib/richBlog/ArticlePreview';
import { BlogSearchProvider, useBlogSearch } from '../../../app/blog/BlogSearchWrapper';
import { Hint } from '../../../lib/richBlog/Hint';
import { RichBlogBlock } from '../../../lib/richBlog/RichBlogBlock';
import { isRichBlogBlock, type RichBlogBlock as Block } from '../../../lib/richBlog/types';
import { BodyEditor } from 'tjg-admin-body-editor';
import PostSearchBar from '../../../app/blog/PostSearchBar';
import BlogContent from '../../../app/blog/BlogContent';
import { normalizeBlogTables } from '../../../lib/normalizeBlogTables';
import SiteRichBlogBlock from '../../../app/blog/SiteRichBlogBlock';
import { CategoryHeader } from '../../../app/components/ui/Rows';
import { ThemeProvider } from '../../../app/components/ThemeProvider';
import '../../../lib/richBlog/rich-blog.css';

function ListProbe() {
  const state = useBlogSearch();
  return <div className="blog-posts-slide-wrapper">
    <input aria-label="Filter" value={state.searchQuery} onChange={event => state.setSearchQuery(event.target.value)}/>
    <button onClick={() => state.setActiveCategory('design')}>Design</button>
    <button disabled={state.loading} onClick={state.loadMore}>Load more</button>
    <output>{state.activeCategory} {state.filteredPosts.map(post => post.slug).join(',')}</output>
    <div style={{height:1600}}/>
    <a href="/article">Read</a>
  </div>;
}

const image = (name: string) => ({ _type: 'image' as const, asset: { _type: 'reference' as const, _ref: `image-${name}-1200x800-png` }, alt: `${name} screenshot` });
export const samples: Block[] = [
  { _type: 'imageComparison', _key: 'compare', title: 'A clearer interface', before: image('before'), after: image('after'), beforeLabel: 'Original', afterLabel: 'Redesign', initialPosition: 50, caption: 'Drag the divider to explore the changes.' },
  { _type: 'chart', _key: 'chart', title: 'Rendering performance', chartType: 'line', data: 'Month,Before,After\nJan,120,80\nFeb,160,90\nMar,140,70', xLabel: 'Month', yLabel: 'Render time', unit: 'ms', caption: 'Lower render times after the redesign.', source: 'Device benchmark' },
  { _type: 'interactiveHtml', _key: 'demo', title: 'Explore the result', html: '<label>Value <input id="value" type="range" min="0" max="100" value="50"></label><p id="result">50</p><p id="isolation"></p>', javascript: 'document.getElementById("value").addEventListener("input",event=>{document.getElementById("result").textContent=event.target.value;});try{parent.document.body.dataset.escaped="yes";document.getElementById("isolation").textContent="not isolated"}catch{document.getElementById("isolation").textContent="Isolated"}fetch("https://blocked.example/test").then(()=>{document.body.dataset.network="allowed"}).catch(()=>{document.body.dataset.network="blocked"});', fallbackText: 'Move the slider to adjust the value from zero to one hundred.', height: 320 },
  { _type: 'codeBlock', _key: 'code', title: 'A small implementation detail', filename: 'widget.ts', language: 'typescript', code: 'export function renderWidget(count: number) {\n  const label = `Followers: ${count}`;\n  return label;\n}', highlightLines: '2-3', showLineNumbers: true, caption: 'Highlighted lines show how the label is built.' },
  { _type: 'accordion', _key: 'accordion', title: 'How this works', items: [{ _key: 'method', title: 'Methodology', text: 'These measurements use the same example workload.' }, { _key: 'details', title: 'Additional detail', text: 'The full explanation belongs inside this section.' }] },
  { _type: 'dataTable', _key: 'table', title: 'Compatibility', data: 'Feature,Site,Admin,Studio\nCharts,Available,Editable,Editable\nExpandable sections,Available,Editable,Editable', firstColumnHeader: true, caption: 'All three editors share the same document fields.' },
];
const originals = [
  { _type: 'block', _key: 'intro', style: 'normal', customMetadata: { preserve: true }, markDefs: [{ _key: 'research', _type: 'researchNote', note: 'Keep annotation' }], children: [{ _type: 'span', _key: 'span-original', text: 'A retained introduction.', marks: ['research'] }] },
  { _type: 'futureBlock', _key: 'future', custom: { nested: ['must', 'survive'] } },
  { _key: 'crop', ...image('before'), crop: { left: .1, right: .1, top: .05, bottom: 0 }, hotspot: { x: .5, y: .5, width: .4, height: .4 }, caption: 'Retain original crop' },
  { _type: 'callout', _key: 'callout', title: 'Keep this', text: 'Existing callout body', tone: 'tip', icon: { svg: '<svg></svg>' } },
];
function LongArticle() {
  const copy = 'Paragraphs must stay readable while the chart, comparison, code and interactive example load. ';
  return <ThemeProvider seslRedesign><main className="post-reader" style={{ maxWidth: 1200, margin: 'auto', padding: 16 }}>
    <h1>Reader stress test</h1>
    <article className="body-text portable-text">
      <p>Introduction before the slow embed.</p>
      <BlogContent content='<figure class="wp-block-embed"><div class="wp-block-embed__wrapper"><a data-iframe-src="https://www.youtube.com/embed/test" href="https://www.youtube.com/embed/test">Video preview</a></div></figure>' />
      {Array.from({length: 8}, (_, index) => <section key={index}>
        <h2 className="content-heading-h1">Section {index + 1}</h2>
        <p>{copy.repeat(5)}</p>
        {samples.map(block => <SiteRichBlogBlock key={block._key} block={block} images={{ projectId: 'test123', dataset: 'production' }} />)}
        <p>{copy.repeat(4)}</p>
      </section>)}
      <p>End of the article.</p>
    </article>
  </main></ThemeProvider>;
}

function Fixture() {
  const [saved, setSaved] = useState('');
  if (location.pathname === '/embed-scroll') return <main>
    <h1>Scroll past a player</h1>
    <div style={{height: 1600}} />
    <BlogContent content='<a class="blog-embed-link" href="https://www.youtube.com/embed/test" data-iframe-src="https://www.youtube.com/embed/test">Player preview</a>' />
    <div style={{height: 1600}} />
  </main>;
  if (location.pathname === '/figma-scroll') return <main>
    <h1>Project proposal</h1>
    <div style={{height: 1600}} />
    <BlogContent content='<a class="blog-embed-link" href="https://embed.figma.com/deck/test" data-iframe-src="https://embed.figma.com/deck/test">Deck preview</a>' />
    <div style={{height: 1600}} />
  </main>;
  if (location.pathname === '/stress') return <LongArticle />;
  if (location.pathname === '/list') return <BlogSearchProvider initialPage={{posts:[],hasMore:true}}>
    <h1>List</h1><ListProbe/>
  </BlogSearchProvider>;
  if (location.pathname === '/preview') return <ArticlePreview post={{title:'Draft', body:[{_type:'block',style:'h2',children:[{text:'Draft heading'}]}, ...samples,
    {_type:'block',alignment:'center',children:[{text:'Centred',marks:['strike-through']}]},
    {_type:'legacyHtml',html:'<p>Backup</p><script>document.body.innerHTML="ran"</script>'}
  ]}} images={{projectId:'test123',dataset:'production'}}/>;
  const isAdmin = location.pathname === '/admin';
  if (location.pathname === '/article-spacing') return <ThemeProvider seslRedesign><main className="post-reader" style={{ maxWidth: 1200, margin: '20px auto', padding: 16 }}><h1>Article spacing</h1><article className="body-text portable-text"><p>A paragraph introducing the table.</p><SiteRichBlogBlock block={samples.find(block => block._type === 'dataTable')!} images={{ projectId: 'test123', dataset: 'production' }} /><h3 className="content-heading-h2">Expandable sections</h3><p>A paragraph introducing the accordion.</p><SiteRichBlogBlock block={samples.find(block => block._type === 'accordion')!} images={{ projectId: 'test123', dataset: 'production' }} /></article></main></ThemeProvider>;
  if (location.pathname === '/search-article') return <ThemeProvider seslRedesign><main><h1>Search</h1><PostSearchBar/><article className="body-text">
    <div hidden>workload</div><SiteRichBlogBlock block={samples.find(block => block._type === 'accordion')!} images={{ projectId: 'test123', dataset: 'production' }} />
  </article></main></ThemeProvider>;
  if (location.pathname === '/stacked') return <main style={{width:612}}><h1>Chart</h1><RichBlogBlock block={{_type:'chart',title:'Work across three stages',chartType:'stackedBar',summary:'mean',unit:'ms',data:'Run,Fetch,Process,Render\nA,32,21,16\nB,28,19,17\nC,35,16,15'}} images={{projectId:'test123',dataset:'production'}}/></main>;
  if (location.pathname === '/stacked-chart') return <main><h1>Stacked chart</h1><RichBlogBlock block={{ _type: 'chart', title: 'Results', chartType: 'stackedBar', legendMode: 'show', data: 'Year,Passed,Other\n2025,12,32\n2026,18,46' }} images={{ projectId: 'test123', dataset: 'production' }} /></main>;
  if (location.pathname === '/bar-chart') return <main className="body-text" style={{ maxWidth: 1000, margin: '0 auto', padding: 16 }}><h1>Interactive chart</h1><RichBlogBlock block={{ _type: 'chart', title: 'Visitors', caption: 'Synthetic daily visitors in April', chartType: 'bar', data: 'Day,Desktop,Mobile\n' + Array.from({ length: 30 }, (_, index) => `2026-04-${String(index + 1).padStart(2, '0')},${100 + index * 5},${80 + index * 7}`).join('\n') }} images={{ projectId: 'test123', dataset: 'production' }} /></main>;
  if (location.pathname === '/accordion-site') return <ThemeProvider seslRedesign><main style={{ maxWidth: 800, margin: '20px auto', padding: 16 }}><CategoryHeader>Reference category</CategoryHeader><article className="body-text"><SiteRichBlogBlock block={samples.find(block => block._type === 'accordion')!} images={{ projectId: 'test123', dataset: 'production' }} /></article></main></ThemeProvider>;
  return <main style={{ maxWidth: 920, margin: '0 auto', padding: 16 }}>
    <button type="button" onClick={() => { document.documentElement.dataset.theme = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'; }}>Toggle theme</button>
    <h1>{isAdmin ? 'Blog composer' : 'Rich blog blocks'}</h1>
    {!isAdmin && <p>Explore <Hint definition={{ _type: 'hint', title: 'A useful detail', text: 'This explanation appears on hover, keyboard focus or tap.', footer: 'Editable in Admin and Studio' }}>annotated text</Hint>.</p>}
    {isAdmin ? <><div id="post-editor-options-slot" /><form id="post-editor-form" onSubmit={event => { event.preventDefault(); setSaved(String(new FormData(event.currentTarget).get('body'))); }}>
      <BodyEditor initialBodyJson={JSON.stringify([...originals, ...samples])} initialLegacyHtml="" />
      <button type="submit">Save post fixture</button>
    </form><output data-testid="saved-json">{saved}</output><div data-testid="saved-reader">{saved && (JSON.parse(saved) as Block[]).filter(isRichBlogBlock).map(block => <RichBlogBlock key={block._key} block={block} images={{ projectId: 'test123', dataset: 'production' }} />)}</div></>
      : <article className="body-text">{samples.map(block => <RichBlogBlock key={block._key} block={block} images={{ projectId: 'test123', dataset: 'production' }} />)}<BlogContent content={normalizeBlogTables('<figure class="wp-block-table"><table><caption>Preserved article table</caption><thead><tr><th scope="col">Feature</th><th scope="col">Details</th></tr></thead><tbody><tr><th scope="row">Legacy HTML</th><td><a href="https://example.com">Preserved link</a></td></tr></tbody></table><figcaption>Example legacy caption</figcaption></figure>')} /></article>}
  </main>;
}
createRoot(document.getElementById('fixture')!).render(<Fixture />);
