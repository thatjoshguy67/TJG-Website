import { renderToStaticMarkup } from 'react-dom/server';
import { articleWords, hasArticleBody } from '../lib/richBlog/article';
import { ArticlePreview } from '../lib/richBlog/ArticlePreview';
import PortableTextContent from '../app/blog/PortableTextContent';
import type { PortableTextBlock } from '../lib/portableText';
jest.mock('../lib/sanity', () => ({ getSanityImageUrl: () => null }));

it('renders the same alignment and marks in draft previews and the published article', () => {
  const blocks: PortableTextBlock[] = [{_type:'block',alignment:'center',markDefs:[{_type:'link',_key:'url',href:'#more'}],
    children:[{_type:'span',text:'Two words',marks:['strike-through','url']}]}];
  const preview = renderToStaticMarkup(<ArticlePreview post={{body:blocks}} images={{projectId:'test123',dataset:'production'}}/>);
  const reader = renderToStaticMarkup(<PortableTextContent blocks={blocks}/>);
  for (const html of [preview, reader]) {
    expect(html).toContain('text-align:center');
    expect(html).toContain('<s>Two words</s>');
  }
  expect(reader).toContain('href="#more"');
  expect(reader).not.toContain('_blank');
});

it('counts prose once, skips datasets and respects the active body', () => {
  const post = {contentSource:'portableText',legacyHtml:'<p>Hi <b>every</b>one</p><script>bad()</script>',
    body:[{_type:'legacyHtml',html:'<p>One</p><table><tr><td>ignored</td></tr></table>'},
      {_type:'codeBlock',code:'const ignored = 0'}, {_type:'accordion',items:[{title:'More',text:'Three words here'}]}]};
  expect(articleWords(post)).toBe(5);
  expect(articleWords({...post,contentSource:'legacyHtml'})).toBe(2);
  expect(hasArticleBody({...post,body:[{_type:'block',children:[{text:'  '}]}]})).toBe(false);
  expect(hasArticleBody({...post,body:[{_type:'image',asset:{_ref:'photo'}}]})).toBe(true);
});
