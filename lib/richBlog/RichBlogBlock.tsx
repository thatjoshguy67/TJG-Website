'use client';

import { lazy, Suspense, useEffect, useId, useRef, useState, type CSSProperties } from 'react';
import { Button } from './shadcn/button';
import { Slider } from './shadcn/slider';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './shadcn/card';
import { CodeBlock } from './CodeBlock';
import { Accordion, type AccordionUi } from './Accordion';
import { DataTable } from './DataTable';
import { BackAndForth, ExpandAlt, Sync } from '@thatjoshguy/oneui-icons';
import { buildInteractiveDocument } from './interactiveDocument';
import { richImageSource } from './images';
import type { ImageComparisonBlock, ImageConfig, InteractiveHtmlBlock, RichBlogBlock as Block } from './types';

const Chart = lazy(() => import('./Chart').then(module => ({ default: module.Chart })));

function ImageComparison({ block, images }: { block: ImageComparisonBlock; images: ImageConfig }) {
  const id = useId();
  const initial = Number.isFinite(block.initialPosition) ? Math.max(0, Math.min(100, block.initialPosition!)) : 50;
  const [position, setPosition] = useState(initial);
  const [sideBySide, setSideBySide] = useState(false);
  const before = richImageSource(block.before, images), after = richImageSource(block.after, images);
  const vertical = block.orientation === 'vertical';
  const beforeLabel = block.beforeLabel || 'Before', afterLabel = block.afterLabel || 'After';
  if (!before || !after) return <p className="rich-blog-note">Add both images to display this comparison.</p>;
  return <>
    <div className="rich-blog-controls"><Button variant="outline" size="sm" type="button" aria-pressed={sideBySide} onClick={() => setSideBySide(value => !value)}><BackAndForth size={18} color="currentColor" aria-hidden="true" />Side by side</Button><Button variant="outline" size="sm" type="button" onClick={() => setPosition(initial)}><Sync size={18} color="currentColor" aria-hidden="true" />Reset position</Button></div>
    <div className={`rich-blog-compare${sideBySide ? ' rich-blog-compare--paired' : ''}`} style={{ '--rb-image-ratio': before.width / before.height, '--rb-position': `${position}%` } as CSSProperties} data-orientation={vertical ? 'vertical' : 'horizontal'} onPointerDown={event => {
      if (sideBySide || event.button !== 0) return;
      event.currentTarget.setPointerCapture(event.pointerId);
      const rect = event.currentTarget.getBoundingClientRect();
      setPosition(Math.max(0, Math.min(100, (vertical ? (event.clientY - rect.top) / rect.height : (event.clientX - rect.left) / rect.width) * 100)));
    }} onPointerMove={event => {
      if (sideBySide || !event.currentTarget.hasPointerCapture(event.pointerId)) return;
      const rect = event.currentTarget.getBoundingClientRect();
      setPosition(Math.max(0, Math.min(100, (vertical ? (event.clientY - rect.top) / rect.height : (event.clientX - rect.left) / rect.width) * 100)));
    }} onPointerUp={event => { if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId); }}>
      {/* Both images use the same full-size plane; revealing never stretches or crops one differently. */}
      {/* eslint-disable @next/next/no-img-element */}
      <div className="rich-blog-compare-image rich-blog-compare-before"><img src={before.url} alt={block.before?.alt || beforeLabel} width={before.width} height={before.height} loading="lazy" decoding="async" /><span>{beforeLabel}</span></div>
      <div className="rich-blog-compare-image rich-blog-compare-after"><img src={after.url} alt={block.after?.alt || afterLabel} width={after.width} height={after.height} loading="lazy" decoding="async" /><span>{afterLabel}</span></div>
      {/* eslint-enable @next/next/no-img-element */}
      {!sideBySide && <div className="rich-blog-compare-divider" aria-hidden="true"><span><BackAndForth size={20} color="currentColor" /></span></div>}
    </div>
    <div className="rich-blog-compare-range"><span id={`${id}-label`}>{beforeLabel} / {afterLabel}</span><Slider id={id} value={[position]} min={0} max={100} step={1} disabled={sideBySide} thumbLabel="Image comparison position" valueText={`${Math.round(position)}% ${beforeLabel}, ${Math.round(100 - position)}% ${afterLabel}`} onValueChange={([value]) => setPosition(value)} /><output>{Math.round(position)}%</output></div>
  </>;
}

function InteractiveHtml({ block, images }: { block: InteractiveHtmlBlock; images: ImageConfig }) {
  const [running, setRunning] = useState(false);
  const [documentHtml, setDocumentHtml] = useState('');
  const [fullscreenError, setFullscreenError] = useState('');
  const frame = useRef<HTMLIFrameElement>(null);
  const container = useRef<HTMLDivElement>(null);
  const launch = useRef<HTMLButtonElement>(null);
  const fallback = richImageSource(block.fallbackImage, images);
  const height = Number.isFinite(block.height) ? Math.max(240, Math.min(1200, block.height!)) : 480;
  useEffect(() => {
    if (!running) return;
    const update = () => frame.current?.contentWindow?.postMessage({ type: 'tjg-theme', dark: document.documentElement.dataset.theme === 'dark' }, '*');
    const observer = new MutationObserver(update);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    return () => observer.disconnect();
  }, [running]);
  async function fullscreen() {
    try { await container.current?.requestFullscreen(); setFullscreenError(''); }
    catch { setFullscreenError('Fullscreen is unavailable in this browser.'); }
  }
  function stop() {
    if (document.fullscreenElement === container.current) void document.exitFullscreen();
    setRunning(false); launch.current?.focus();
  }
  return <div ref={container} className={`rich-blog-interactive${running ? ' is-running' : ''}`}>
    <div className="rich-blog-controls">
      <Button ref={launch} type="button" size="sm" onClick={() => {
        if (running) { stop(); return; }
        setDocumentHtml(buildInteractiveDocument(block, document.documentElement.dataset.theme === 'dark')); setRunning(true);
      }}>{running ? 'Close interactive' : 'Load interactive'}</Button>
      {running && <Button type="button" variant="outline" size="sm" onClick={fullscreen}><ExpandAlt size={18} color="currentColor" aria-hidden="true" />Fullscreen</Button>}
    </div>
    {fullscreenError && <p role="status" className="rich-blog-note">{fullscreenError}</p>}
    <div className="rich-blog-interactive-fallback">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {fallback && <img src={fallback.url} alt={block.fallbackImage?.alt || ''} width={fallback.width} height={fallback.height} loading="lazy" />}
      <p>{block.fallbackText || 'Load the interactive to explore this visualisation.'}</p>
    </div>
    {running && <iframe ref={frame} className="rich-blog-frame" title={block.title || 'Interactive visualisation'} sandbox="allow-scripts" referrerPolicy="no-referrer" srcDoc={documentHtml} style={{ height }} />}
  </div>;
}

export function RichBlogBlock({ block, images, accordionUi }: { block: Block; images: ImageConfig; accordionUi?: AccordionUi }) {
  if (block._type === 'accordion') return <Accordion block={block} ui={accordionUi} />;
  return <figure className={`rich-blog rb-shadcn rich-blog--${block._type}`} data-rich-block={block._type}>
    <Card>
      {(block.title || block.caption) && <CardHeader>{block.title && <CardTitle className="rich-blog-title">{block.title}</CardTitle>}{block.caption && block._type !== 'dataTable' && <CardDescription>{block.caption}</CardDescription>}</CardHeader>}
      <CardContent>
        {block._type === 'imageComparison' ? <ImageComparison block={block} images={images} /> : block._type === 'chart' ? <Suspense fallback={<p className="rich-blog-note">Loading chart…</p>}><Chart block={block} /></Suspense> : block._type === 'codeBlock' ? <CodeBlock block={block} /> : block._type === 'dataTable' ? <DataTable block={block} /> : <InteractiveHtml block={block} images={images} />}
      </CardContent>
    </Card>
  </figure>;
}
