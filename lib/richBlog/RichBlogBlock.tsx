'use client';

import { useEffect, useId, useRef, useState, type CSSProperties, type PointerEvent } from 'react';
import { CodeBlock } from './CodeBlock';
import { Accordion, SectionHeader, type AccordionUi } from './Accordion';
import { DataTable } from './DataTable';
import { BackAndForth } from '@thatjoshguy/oneui-icons';
import { interactiveNeedsOutline, interactiveTypography } from './interactiveAppearance';
import { buildInteractiveDocument } from './interactiveDocument';
import { richImageSource } from './images';
import type { ImageComparisonBlock, ImageConfig, InteractiveHtmlBlock, RichBlogBlock as Block } from './types';
import { Chart } from './Chart';
import { useNearViewport } from './nearViewport';

const clamp = (value: number) => Math.max(0, Math.min(100, value));

function ImageComparison({ block, images }: { block: ImageComparisonBlock; images: ImageConfig }) {
  const id = useId();
  const initial = Number.isFinite(block.initialPosition) ? clamp(block.initialPosition!) : 50;
  const [position, setPosition] = useState(initial);
  const handle = useRef<HTMLDivElement>(null);
  const before = richImageSource(block.before, images), after = richImageSource(block.after, images);
  const vertical = block.orientation === 'vertical';
  const beforeLabel = block.beforeLabel || 'Before', afterLabel = block.afterLabel || 'After';
  function move(event: PointerEvent<HTMLDivElement>) {
    const rect = event.currentTarget.getBoundingClientRect();
    setPosition(clamp((vertical ? (event.clientY - rect.top) / rect.height : (event.clientX - rect.left) / rect.width) * 100));
  }
  if (!before || !after) return <p className="rich-blog-note">Add both images to display this comparison.</p>;
  return <div className="rich-blog-compare" style={{ '--rb-image-ratio': before.width / before.height, '--rb-position': `${position}%` } as CSSProperties} data-orientation={vertical ? 'vertical' : 'horizontal'} onPointerDown={event => {
    if (event.button !== 0) return;
    handle.current?.focus({ preventScroll: true });
    event.currentTarget.setPointerCapture(event.pointerId); move(event);
  }} onPointerMove={event => {
    if (event.currentTarget.hasPointerCapture(event.pointerId)) move(event);
  }} onPointerUp={event => { if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId); }}>
    {/* Both images share a full-size plane; revealing never stretches one differently. */}
    {/* eslint-disable @next/next/no-img-element */}
    <div className="rich-blog-compare-image rich-blog-compare-before"><img src={before.url} alt={block.before?.alt || beforeLabel} width={before.width} height={before.height} loading="lazy" decoding="async" draggable={false} /><span>{beforeLabel}</span></div>
    <div className="rich-blog-compare-image rich-blog-compare-after"><img src={after.url} alt={block.after?.alt || afterLabel} width={after.width} height={after.height} loading="lazy" decoding="async" draggable={false} /><span>{afterLabel}</span></div>
    {/* eslint-enable @next/next/no-img-element */}
    <div className="rich-blog-compare-divider" aria-hidden="true" />
    <div ref={handle} id={id} className="rich-blog-compare-handle" role="slider" tabIndex={0} aria-label="Image comparison position" aria-orientation={vertical ? 'vertical' : 'horizontal'} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(position)} aria-valuetext={`${Math.round(position)}% ${beforeLabel}, ${Math.round(100 - position)}% ${afterLabel}`} onKeyDown={event => {
      const delta = event.shiftKey ? 10 : 1;
      const next = event.key === 'Home' ? 0 : event.key === 'End' ? 100 : ['ArrowRight', 'ArrowDown'].includes(event.key) ? position + delta : ['ArrowLeft', 'ArrowUp'].includes(event.key) ? position - delta : event.key === 'PageUp' ? position + 10 : event.key === 'PageDown' ? position - 10 : null;
      if (next === null) return;
      event.preventDefault(); setPosition(clamp(next));
    }}><BackAndForth size={20} color="currentColor" aria-hidden="true" /></div>
  </div>;
}

function InteractiveHtml({ block, images }: { block: InteractiveHtmlBlock; images: ImageConfig }) {
  const { ref, ready } = useNearViewport();
  const [loaded, setLoaded] = useState(false);
  const [documentHtml, setDocumentHtml] = useState('');
  const [outlined, setOutlined] = useState(true);
  const frame = useRef<HTMLIFrameElement>(null);
  const fallback = richImageSource(block.fallbackImage, images);
  const height = Number.isFinite(block.height) ? Math.max(240, Math.min(1200, block.height!)) : 480;
  const { html, css, javascript } = block;
  useEffect(() => {
    if (!ready) return;
    let cancelled = false;
    void import('./interactiveFont').then(({ interactiveFont }) => { if (!cancelled) setDocumentHtml(buildInteractiveDocument({ _type: 'interactiveHtml', html, css, javascript }, document.documentElement.dataset.theme === 'dark', interactiveFont)); }).catch(() => { /* Keep the authored fallback. */ });
    return () => { cancelled = true; };
  }, [ready, html, css, javascript]);
  useEffect(() => {
    if (!documentHtml) return;
    const update = () => { const element = frame.current; if (element) element.contentWindow?.postMessage({ type: 'tjg-theme', dark: document.documentElement.dataset.theme === 'dark', typography: interactiveTypography(element) }, '*'); };
    const receive = (event: MessageEvent) => {
      if (event.source !== frame.current?.contentWindow || event.data?.type !== 'tjg-frame-background') return;
      const layers: unknown = event.data.background;
      if (Array.isArray(layers) && layers.length === 2 && layers.every(value => typeof value === 'string' && value.length < 150) && frame.current) setOutlined(interactiveNeedsOutline(frame.current, layers));
    };
    window.addEventListener('message', receive);
    const observer = new MutationObserver(update);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    observer.observe(document.body, { attributes: true, attributeFilter: ['class', 'style'] });
    return () => { observer.disconnect(); window.removeEventListener('message', receive); };
  }, [documentHtml]);
  return <div ref={ref} style={{ '--frame-height': `${height}px` } as CSSProperties} className={`rich-blog-interactive${loaded ? ' is-running' : ''}`}>
    <div className="rich-blog-interactive-fallback">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {fallback && <img src={fallback.url} alt={block.fallbackImage?.alt || ''} width={fallback.width} height={fallback.height} loading="lazy" />}
      <p>{block.fallbackText || 'Interactive visualisation.'}</p>
    </div>
    {documentHtml && <iframe ref={frame} className="rich-blog-frame" data-outline={outlined} title={block.title || 'Interactive visualisation'} sandbox="allow-scripts" referrerPolicy="no-referrer" srcDoc={documentHtml} style={{ height }} onLoad={() => { setLoaded(true); frame.current?.contentWindow?.postMessage({ type: 'tjg-theme', dark: document.documentElement.dataset.theme === 'dark', typography: frame.current ? interactiveTypography(frame.current) : undefined }, '*'); }} />}
  </div>;
}

export function RichBlogBlock({ block, images, accordionUi }: { block: Block; images: ImageConfig; accordionUi?: AccordionUi }) {
  const captionId = useId();
  const Header = accordionUi?.Header || SectionHeader;
  if (block._type === 'accordion') return <Accordion block={block} ui={accordionUi} />;
  return <figure className={`rich-blog rb-shadcn rich-blog--${block._type}`} data-rich-block={block._type} aria-label={block.title} aria-describedby={block.caption && block._type !== 'chart' ? captionId : undefined}>
    {block._type === 'dataTable' && block.title && <Header>{block.title}</Header>}
    {block._type === 'imageComparison' ? <ImageComparison block={block} images={images} /> : block._type === 'chart' ? <Chart block={block} /> : block._type === 'codeBlock' ? <CodeBlock block={block} /> : block._type === 'dataTable' ? <DataTable block={block} captionId={captionId} /> : <InteractiveHtml block={block} images={images} />}
    {block.caption && block._type !== 'chart' && <figcaption id={captionId} className="rich-blog-caption">{block.caption}</figcaption>}
  </figure>;
}
