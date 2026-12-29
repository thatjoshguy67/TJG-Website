import { collectNotes } from '../../lib/richBlog/notes';
import { Fragment } from 'react';
import { calloutHtml } from '../../lib/callout';
import { uniqueHeadingId } from '../../lib/headings';
import { safeContentHref, opensExternally } from '../../lib/contentUrls';
import Image from 'next/image';
import { BLOG_IMAGE_SIZES, LEADING_IMAGE_TEXT_LIMIT } from '../../lib/blogImages';
import type React from 'react';
import { getEmbedHtmlForKey, processContentWithEmbeds } from '../../lib/blogContentProcessing';
import { getSanityImageUrl, type SanityImageSource } from '../../lib/sanity';
import type { PortableTextBlock, PortableTextMarkDef, PortableTextSpan } from '../../lib/portableText';
import BlogButton from './BlogButton';
import BlogContent, { NativeSlideshow } from './BlogContent';
import MathContent from './MathContent';
import { SiteRichBlogBlock, Hint } from './ArticleExtras';
import { isRichBlogBlock } from '../../lib/richBlog/types';
import { sanityConfig } from '../../lib/sanity.config';

interface PortableTextContentProps {
  blocks: PortableTextBlock[];
}

function getMarkDef(markDefs: PortableTextMarkDef[] | undefined, mark: string) {
  return markDefs?.find(def => def._key === mark);
}

function renderSpan(span: PortableTextSpan, markDefs: PortableTextMarkDef[] | undefined, index: number) {
  let node: React.ReactNode = span.text || '';

  for (const mark of span.marks || []) {
    const def = getMarkDef(markDefs, mark);
    if (def?._type === 'hint' && def.text) {
      node = <Hint key={`${span._key || index}-${mark}`} definition={{ ...def, _type: 'hint', text: def.text }}>{node}</Hint>;
    } else if (def?._type === 'link' && def.href) {
      node = (
        <a key={`${span._key || index}-${mark}`} href={safeContentHref(def.href) || undefined} target={opensExternally(def.href) ? '_blank' : undefined} rel="noopener noreferrer">
          {node}
        </a>
      );
    } else if (mark === 'strike-through') {
      node = <s key={mark}>{node}</s>;
    } else if (mark === 'strong') {
      node = <strong key={`${span._key || index}-${mark}`}>{node}</strong>;
    } else if (mark === 'em') {
      node = <em key={`${span._key || index}-${mark}`}>{node}</em>;
    } else if (mark === 'code') {
      node = <code key={`${span._key || index}-${mark}`}>{node}</code>;
    } else if (mark === 'underline') {
      node = <u key={`${span._key || index}-${mark}`}>{node}</u>;
    }
  }

  return <span key={span._key || index}>{node}</span>;
}

function renderChildren(block: PortableTextBlock, references?: Map<object,number[]>) {
  return block.children?.map((span,index)=><Fragment key={span._key||index}>
    {renderSpan(span,block.markDefs,index)}
    {references?.get(span)?.map(n=><sup key={n}><a id={'cite-'+n} href={'#note-'+n} aria-label={'Footnote '+n}>[{n}]</a></sup>)}
  </Fragment>);
}

function PortableImage({ block, leading }: { block: PortableTextBlock; leading: boolean }) {
  const image = block as SanityImageSource;
  const src = getSanityImageUrl(image);
  const dimensions = image?.asset?._ref?.match(/-(\d+)x(\d+)-[^-]+$/);
  // Unknown legacy asset dimensions: avoid inventing an aspect ratio.
  // eslint-disable-next-line @next/next/no-img-element
  if (!dimensions) return src ? <figure className="portable-image portable-image--intrinsic"><img src={src} alt={block.alt || block.caption || ''} loading={leading ? "eager" : "lazy"} fetchPriority={leading ? "high" : "auto"} decoding="async" />{block.caption && <figcaption>{block.caption}</figcaption>}</figure> : null;
  const crop = image?.crop;
  const width = Math.max(1, Math.round(Number(dimensions[1]) * (1 - (crop?.left || 0) - (crop?.right || 0))));
  const height = Math.max(1, Math.round(Number(dimensions[2]) * (1 - (crop?.top || 0) - (crop?.bottom || 0))));
  if (!src) return null;

  return (
    <figure className="portable-image" style={{ '--blog-media-ratio': width / height } as React.CSSProperties}>
      <div className="portable-image-frame">
        <Image
          src={src}
          data-full={getSanityImageUrl(image,Math.min(width,4096)) || src}
          loading={leading ? "eager" : "lazy"}
          fetchPriority={leading ? "high" : "auto"}
          alt={block.alt || block.caption || ''}
          width={width}
          height={height}
          sizes={leading ? BLOG_IMAGE_SIZES : `auto, ${BLOG_IMAGE_SIZES}`}
          style={{ width: '100%', height: 'auto' }}
        />
      </div>
      {block.caption && <figcaption>{block.caption}</figcaption>}
    </figure>
  );
}

function alignment(block: PortableTextBlock): React.CSSProperties | undefined {
  return block.alignment === 'center' || block.alignment === 'right' ? {textAlign:block.alignment} : undefined;
}

function renderBlock(block: PortableTextBlock, index: number, leading: boolean, heading?: { id: string; level: number }, references?:Map<object,number[]>) {
  const key = block._key || index;

  if (isRichBlogBlock(block)) return <SiteRichBlogBlock key={key} block={block} images={sanityConfig} />;

  if (block._type === 'callout') {
    return <div key={key} dangerouslySetInnerHTML={{ __html: calloutHtml(block) }} />;
  }

  if (block._type === 'gallery') {
    const images = (block.images ?? []).filter(image => image.asset);
    if (!images.length) return null;
    const slides = images.flatMap(image => {
      const source = image as SanityImageSource;
      const src = getSanityImageUrl(source);
      if (!src) return [];
      const width = source?.asset?._ref?.match(/-(\d+)x\d+-/)?.[1];
      return [{
        src, alt: image.alt || image.caption || '', caption: image.caption,
        original: getSanityImageUrl(source, Math.min(Number(width) || 1200, 4096)) || src,
      }];
    });
    if (!slides.length) return null;
    return <figure key={key} className="post-gallery">
      {slides.length === 1
        ? <PortableImage block={images[0]} leading={leading} />
        : <NativeSlideshow slides={slides} />}
      {block.caption && <figcaption>{block.caption}</figcaption>}
    </figure>;
  }
  if (block._type === 'image') {
    return <PortableImage key={key} block={block} leading={leading} />;
  }

  if (block._type === 'blogButton' && block.label && block.href) {
    return <BlogButton key={key} label={block.label} href={block.href} iconName={block.iconName} />;
  }

  if (block._type === 'embed' && block.embedKey) {
    const html = getEmbedHtmlForKey(block.embedKey);
    return html ? <BlogContent key={key} content={html} /> : null;
  }

  if (block._type === 'legacyHtml' && block.html) {
    return <BlogContent key={key} content={processContentWithEmbeds(block.html, { prioritizeLeadingImage: leading })} />;
  }

  const children = renderChildren(block,references);
  if (!children?.length) return null;

  if (block.listItem === 'bullet') {
    return <li key={key} style={alignment(block)}>{children}</li>;
  }
  if (block.listItem === 'number') {
    return <li key={key} style={alignment(block)}>{children}</li>;
  }

  if (heading) {
    const Tag = `h${heading.level}` as 'h2' | 'h3' | 'h4' | 'h5' | 'h6';
    return <Tag key={key} style={alignment(block)} id={heading.id} className={`content-heading-${block.style}`}>{children}</Tag>;
  }
  return block.style === 'blockquote' ? <blockquote key={key} style={alignment(block)}>{children}</blockquote> : <p key={key} style={alignment(block)}>{children}</p>;
}

export default function PortableTextContent({ blocks }: PortableTextContentProps) {
  const {notes,references} = collectNotes(blocks);
  const renderedBlocks: React.ReactNode[] = [];
  const ids = new Map<string, number>();
  const shift = blocks.some(b => b.style === 'h1') ? 1 : 0;
  let previousHeading = 1;
  let index = 0;
  const firstMediaIndex = blocks.findIndex(block => ['image', 'gallery', 'embed', 'legacyHtml'].includes(block._type));
  const leadingImageIndex = firstMediaIndex >= 0 && ['image', 'gallery', 'legacyHtml'].includes(blocks[firstMediaIndex]._type)
    && blocks.slice(0, firstMediaIndex).reduce((length, block) => length + (block.children || []).reduce((sum, span) => sum + (span.text || '').length, 0), 0) <= LEADING_IMAGE_TEXT_LIMIT
    ? firstMediaIndex : -1;
  function list(level: number, type: 'bullet' | 'number'): React.ReactNode {
    const children: React.ReactNode[] = [];
    const start = index;
    while (index < blocks.length) {
      const block = blocks[index];
      const depth = Math.max(1, Math.min(6, block.level || 1));
      if (!block.listItem || depth < level || (depth === level && block.listItem !== type)) break;
      const key = block._key || index;
      index++;
      const nested: React.ReactNode[] = [];
      while (index < blocks.length && blocks[index].listItem && Math.max(1, Math.min(6, blocks[index].level || 1)) > level) {
        nested.push(list(Math.max(1, Math.min(6, blocks[index].level || 1)), blocks[index].listItem!));
      }
      children.push(<li key={key} style={alignment(block)}>{renderChildren(block,references)}{nested}</li>);
    }
    const Tag = type === 'number' ? 'ol' : 'ul';
    return <Tag key={`list-${start}`}>{children}</Tag>;
  }
  while (index < blocks.length) {
    const block = blocks[index];
    if (block._type === 'blogButton' && blocks[index + 1]?._type === 'blogButton') {
      const buttons: React.ReactNode[] = [];
      const start = index;
      while (index < blocks.length && blocks[index]._type === 'blogButton') {
        buttons.push(renderBlock(blocks[index], index, false)); index++;
      }
      renderedBlocks.push(<div className="blog-button-group" key={`buttons-${start}`}>{buttons}</div>); continue;
    }
    if (block.listItem) { renderedBlocks.push(list(Math.max(1, Math.min(6, block.level || 1)), block.listItem)); continue; }
    let heading: { id: string; level: number } | undefined;
    if (/^h[1-6]$/.test(block.style || '')) {
      const level = Math.max(2, Math.min(6, Number(block.style![1]) + shift, previousHeading + 1));
      previousHeading = level;
      heading = { level, id: uniqueHeadingId(block.children?.map(s => s.text || '').join('') || 'section', ids) };
    }
    renderedBlocks.push(renderBlock(block, index, index === leadingImageIndex, heading, references));
    index++;
  }
  return <MathContent>{renderedBlocks}
    {notes.length>0 && <section className="article-notes" aria-label="Footnotes"><div className="ui-subheader">Footnotes</div>
      <ol>{notes.map((note,i)=><li key={i} id={'note-'+(i+1)}>{note} <a href={'#cite-'+(i+1)} aria-label={'Return to reference '+(i+1)}>↩</a></li>)}</ol>
    </section>}
  </MathContent>;
}
