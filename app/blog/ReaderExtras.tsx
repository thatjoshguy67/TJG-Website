import { memo, useEffect, useId, useRef, useState } from 'react';
import { Download, Open } from '@thatjoshguy/oneui-icons';
import { safeContentHref } from '../../lib/contentUrls';
import { isArticleImage } from '../../lib/articleImages';
import type { Source } from './ReaderBibliography';

type Resource = { href: string; title: string; domain: string; download: boolean };
export type Extras = { resources: Resource[]; images: HTMLImageElement[] };

export function collectExtras(root: HTMLElement, sources: Source[]): Extras {
  const references = new Set(sources.map(source => source.url));
  const referenceBlocks = new Set(sources.map(source => source.target));
  const links = new Map<string, Resource>();
  let section = '';
  for (const link of root.querySelectorAll<HTMLElement>('.body-text :is(a[href], [class*="content-heading-"])')) {
    if (!(link instanceof HTMLAnchorElement)) {
      section = link.textContent?.trim() || '';
      continue;
    }
    const block = link.closest<HTMLElement>('li,p');
    if (!/^https?:$/.test(link.protocol) || !safeContentHref(link.href) ||
        link.closest('[hidden],sup,.article-notes,.wp-block-footnotes') ||
        references.has(link.href) || (block && referenceBlocks.has(block))) continue;
    const download = link.hasAttribute('download') || /\.(pdf|zip|docx?|pptx?|xlsx?|fig|blend)$/i.test(link.pathname);
    if ((!download && link.origin === location.origin) || links.has(link.href)) continue;
    const domain = link.hostname.replace(/^www\./, '');
    const label = link.textContent?.trim();
    let title = label || link.title || link.querySelector('img')?.alt || domain;
    if (label === 'Open embedded content' || label === link.href) {
      const figma = domain === 'embed.figma.com' || domain === 'figma.com';
      const slug = figma && link.pathname.split('/')[3];
      const caption = link.closest('figure')?.querySelector('figcaption')?.textContent?.trim();
      const authored = !link.title.includes(' embedded content') && link.title;
      const video = domain === 'youtube.com' || domain === 'youtube-nocookie.com';
      title = caption || authored || (slug && slug.replace(/[-_]/g, ' ')) || section || (video ? 'YouTube video' : domain);
    }
    links.set(link.href, { href: link.href, title, domain, download });
  }
  const images = Array.from(root.querySelectorAll<HTMLImageElement>('.body-text img')).filter(isArticleImage);
  return { resources: [...links.values()], images };
}

function ResourceIcon({ host }: { host: string }) {
  const [failed, setFailed] = useState(false);
  const faviconHost = host === 'embed.figma.com' ? 'www.figma.com' : host;
  return <span className="reader-favicon" aria-hidden="true">
    {failed ? host.replace(/^www\./, '')[0].toUpperCase() :
      // eslint-disable-next-line @next/next/no-img-element
      <img width="20" height="20" alt="" loading="lazy" referrerPolicy="no-referrer"
        src={`https://${faviconHost}/favicon.ico`} onError={() => setFailed(true)} />}
  </span>;
}

export const ReaderResources = memo(function ReaderResources({ links }: { links: Resource[] }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  return <div className="reader-section reader-resources" data-open={open || undefined}>
    <button type="button" aria-expanded={open} aria-controls={id} onClick={() => setOpen(!open)}>
      Resources <small>{links.length}</small>
    </button>
    <div id={id} className="reader-fold" inert={!open}><div>
      <ul>{links.map(({ href, title, domain, download }) => <li key={href}>
        <a href={href} target="_blank" rel="noopener noreferrer" download={download || undefined}>
          {open && <ResourceIcon host={new URL(href).hostname} />}
          <span className="reader-resource-label">{title}<small>{domain}</small></span>
          {download ? <Download size={18} color="currentColor" aria-hidden="true" /> :
            <Open size={18} color="currentColor" data-icon-motion="open" aria-hidden="true" />}
        </a>
      </li>)}</ul>
    </div></div>
  </div>;
});

export const ReaderMedia = memo(function ReaderMedia({ images }: { images: HTMLImageElement[] }) {
  const id = useId();
  const panel = useRef<HTMLDivElement>(null);
  const [mode, setMode] = useState<'auto' | 'open' | 'closed'>('auto');
  const [fits, setFits] = useState(false);
  useEffect(() => {
    const media = panel.current;
    const sidebar = media?.parentElement;
    if (!media || !sidebar || mode !== 'auto') return;
    // Measure the natural outline, independent of the space the preview occupies.
    const measure = () => {
      const outline = sidebar.querySelector<HTMLElement>('.reader-section[data-open] .post-outline-scroll > ol');
      const occupied = media.offsetTop + media.firstElementChild!.clientHeight;
      const height = parseFloat(getComputedStyle(sidebar).maxHeight);
      const row = (media.clientWidth - 36) / 3 + 12;
      const unclipped = !outline || outline.offsetHeight <= outline.parentElement!.clientHeight;
      setFits(unclipped && occupied + row <= height && !sidebar.querySelector('.reader-sources[data-open],.reader-resources[data-open]'));
    };
    const resize = new ResizeObserver(measure);
    resize.observe(sidebar);
    sidebar.querySelectorAll(':scope > :not(.reader-media), .post-outline-scroll > ol').forEach(el => resize.observe(el));
    window.addEventListener('resize', measure);
    return () => { resize.disconnect(); window.removeEventListener('resize', measure); };
  }, [mode, images]);

  const preview = mode === 'auto' && fits;
  const open = mode === 'open' || preview;
  return <div className="reader-section reader-media" ref={panel} data-open={open || undefined}>
    <button type="button" aria-expanded={open} aria-controls={id} onClick={() => setMode(open ? 'closed' : 'open')}>
      Media <small>{images.length}</small>
    </button>
    <div id={id} className="reader-fold" inert={!open}><div>
      <div className="reader-thumbnails">
        {open && images.slice(0, preview ? 3 : images.length).map((image, index) => {
          const more = preview && index === 2 && images.length > 3;
          const label = image.dataset.caption || (image.alt !== 'Expand image' && image.alt);
          return <button key={index} type="button" aria-label={more ? 'Show all images' : `View image ${index + 1}${label ? ': ' + label : ''}`}
            data-reader-image={more ? undefined : index} onClick={more ? () => setMode('open') : undefined}>
            {/* Reuse the article's responsive variants at thumbnail resolution. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img alt="" loading="lazy" decoding="async" sizes="96px" srcSet={image.srcset || undefined} src={image.src} />
            {more && <span>+{images.length - 3}</span>}
          </button>;
        })}
      </div>
    </div></div>
  </div>;
});
