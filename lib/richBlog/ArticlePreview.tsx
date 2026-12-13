'use client';
import { collectNotes } from './notes';
import { Fragment, useState, useEffect, type ReactNode } from 'react';
import { articleWords, usesHtml, type Article, type ArticleBlock } from './article';
import { richImageSource } from './images';
import { isRichBlogBlock, type ImageConfig } from './types';
import { Hint } from './Hint';
import { RichBlogBlock } from './RichBlogBlock';

function HtmlPreview({html}: {html: string}) {
  const height = html.length > 3000 ? 640 : 240;
  // Keep legacy markup isolated and inert, including inline event handlers.
  const head = `<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; img-src https: data:; base-uri 'none'; form-action 'none'"><style>body{margin:0;font:18px/1.65 system-ui;color-scheme:light dark;color:CanvasText}img,video{max-width:100%;height:auto}</style>`;
  return <iframe sandbox="" title="HTML preview" referrerPolicy="no-referrer" style={{width:'100%',height,border:0}} srcDoc={head+html} />;
}
function inline(b: ArticleBlock, references: Map<object,number[]>) {
  return b.children?.map((span,i) => {
    let content: ReactNode = span.text;
    for (const mark of span.marks || []) {
      const def = b.markDefs?.find(m => m._key === mark);
      if (def?._type === 'hint' && def.text) content = <Hint definition={{...def,_type:'hint',text:def.text}}>{content}</Hint>;
      else if (def?._type === 'link' || def?._type === 'internalLink') content = <u>{content}</u>;
      else if (mark === 'strong') content = <strong>{content}</strong>;
      else if (mark === 'em') content = <em>{content}</em>;
      else if (mark === 'code') content = <code>{content}</code>;
      else if (mark === 'underline') content = <u>{content}</u>;
      else if (mark === 'strike-through') content = <s>{content}</s>;
    }
    return <Fragment key={i}>{content}{references.get(span)?.map(n=><sup key={n}>[{n}]</sup>)}</Fragment>;
  });
}
type Patterns = {_id:string;body?:ArticleBlock[]}[];
export type PatternLoader = (ids:string[])=>Promise<Patterns>;
export function ArticlePreview({post, images, loadPatterns}: {post: Article; images: ImageConfig; loadPatterns?:PatternLoader}) {
  const [patterns,setPatterns]=useState<Patterns>([]);
  const ids=JSON.stringify([...new Set(post.body?.flatMap(b=>b.pattern?._ref?[b.pattern._ref]:[]) || [])]);
  useEffect(()=>{
    if(!loadPatterns || ids==='[]') return;
    let active=true;
    loadPatterns(JSON.parse(ids)).then(data=>{if(active)setPatterns(data);}).catch(()=>{if(active)setPatterns([]);});
    return ()=>{active=false;};
  },[ids,loadPatterns]);
  const blocks = (post.body || []).flatMap<ArticleBlock>(b=>{
    if(b._type!=='patternBlock') return [b];
    const pattern=patterns.find(p=>p._id===b.pattern?._ref);
    return pattern?.body?.map((item,i)=>({...item,_key:b._key+'-'+i})) || [b];
  });
  const {notes,references} = collectNotes(blocks);
  const shift = blocks.some(b => b.style === 'h1') ? 1 : 0;
  function render(b: ArticleBlock): ReactNode {
    if (isRichBlogBlock(b)) return <RichBlogBlock block={b} images={images}/>;
    if (b._type === 'legacyHtml') return <HtmlPreview html={b.html || ''}/>;
    if (b._type === 'callout') return <aside><strong>{b.title}</strong><div>{b.text}</div></aside>;
    if (b._type === 'blogButton') return <span className="rb-preview-button">{b.label}</span>;
    if (b._type === 'embed') return <small>Reusable embed · {b.embedKey}</small>;
    if (b._type === 'gallery') return <figure><div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(min(150px,100%),1fr))',gap:8}}>
      {b.images?.map((image,i)=><Fragment key={image._key||i}>{render({...image,_type:'image'})}</Fragment>)}</div>{b.caption && <figcaption>{b.caption}</figcaption>}</figure>;
    if (b._type === 'patternBlock') return <small>Synced pattern · {b.title || b.pattern?._ref}</small>;
    if (b._type === 'image') {
      const image = richImageSource({asset:b.asset,crop:b.crop},images);
      // This component is shared with standalone Studio. Sanity resizes the image.
      // eslint-disable-next-line @next/next/no-img-element
      return image ? <figure><img loading="lazy" width={image.width} height={image.height} src={image.url} alt={b.alt || ''}/>{b.caption && <figcaption>{b.caption}</figcaption>}</figure> : <small>Choose an image</small>;
    }
    if (b._type !== 'block') return <small>Preserved block · {b._type}</small>;
    const Tag = /^h[1-6]$/.test(b.style || '') ? ('h'+Math.max(2,Math.min(6,Number(b.style?.[1])+shift))) as 'h2' : b.style === 'blockquote' ? 'blockquote' : 'p';
    return <Tag style={{textAlign:b.alignment === 'center' || b.alignment === 'right' ? b.alignment : undefined}}>{inline(b,references)}</Tag>;
  }
  const children: ReactNode[] = [];
  let cursor = 0;
  function list(level: number, kind: string) {
    const items: ReactNode[] = [];
    const Tag = kind === 'number' ? 'ol' : 'ul';
    while (blocks[cursor] && blocks[cursor].listItem === kind && (blocks[cursor].level || 1) === level) {
      const b = blocks[cursor++];
      const nested: ReactNode[] = [];
      while (blocks[cursor]?.listItem && (blocks[cursor].level || 1) > level) {
        nested.push(list(blocks[cursor].level!, blocks[cursor].listItem!));
      }
      items.push(<li key={cursor} style={{textAlign:b.alignment === 'center' || b.alignment === 'right' ? b.alignment : undefined}}>{inline(b,references)}{nested}</li>);
    }
    return <Tag key={cursor}>{items}</Tag>;
  }
  if (!usesHtml(post)) while (cursor < blocks.length) {
    const b = blocks[cursor];
    if (b.listItem) children.push(list(b.level || 1,b.listItem));
    else { cursor++; children.push(<Fragment key={b._key || 'block-'+cursor}>{render(b)}</Fragment>); }
  }
  return <article className="rb-article-preview">
    {post.title && <header><h1>{post.title}</h1><small>{articleWords({...post,body:blocks}).toLocaleString()} words</small></header>}
    {usesHtml(post) ? <HtmlPreview html={post.legacyHtml || ''}/> : children}
    {!usesHtml(post) && notes.length>0 && <ol aria-label="Footnotes">{notes.map((note,i)=><li key={i}>{note}</li>)}</ol>}
  </article>;
}
