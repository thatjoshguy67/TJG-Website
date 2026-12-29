import { useEffect, useId, useRef, useState } from 'react';

export type Source = { title: string; url?: string; domain?: string; target: HTMLElement };

const sourceHeading = /^(?:bibliography|references|works cited|sources|reference list):?$/i;
const headingSelector = 'h1,h2,h3,h4,h5,h6';

export function collectSources(root: HTMLElement): Source[] {
  const items = new Set<HTMLElement>();
  const title = root.closest('.post-reader')?.querySelector('.post-hero-title')?.textContent?.trim();
  const standalone = sourceHeading.test(title || '');
  for (const body of root.querySelectorAll('.body-text')) {
    const notes = body.querySelectorAll<HTMLElement>('.article-notes li, .wp-block-footnotes li');
    const headings = body.querySelectorAll(headingSelector);
    const isBibliography = (node: Element) => sourceHeading.test(node.textContent?.trim() || '');
    // Avoid scanning every paragraph on articles without a references section.
    if (standalone || Array.from(headings).some(isBibliography)) {
      let collecting = standalone;
      for (const block of body.querySelectorAll<HTMLElement>(headingSelector + ',ol,ul,p')) {
        if (block.closest('[hidden], [data-rich-block], blockquote, figure, li, .article-notes, .wp-block-footnotes')) continue;
        if (block.matches(headingSelector)) collecting = isBibliography(block);
        else if (collecting && block.matches('ol,ul')) {
          block.querySelectorAll<HTMLElement>(':scope > li').forEach(item => items.add(item));
        } else if (collecting && block.textContent?.trim()) items.add(block);
      }
    }
    notes.forEach(item => items.add(item));
  }
  return [...items].sort((a, b) => a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1).map(target => {
    const link = target.querySelector<HTMLAnchorElement>('a[href^="https://"],a[href^="http://"]');
    const text = target.textContent?.replace(/↩.*$/, '').trim() || '';
    const title = target.querySelector('em,cite,i')?.textContent?.trim() ||
      text.replace(/(?:available at:\s*)?https?:\/\/.*$/i, '').trim() || link?.hostname || text;
    return { title, url: link?.href, domain: link?.hostname.replace(/^www\./, ''), target };
  }).filter(item => item.title);
}

export default function ReaderBibliography({ sources }: { sources: Source[] }) {
  const panel = useRef<HTMLDivElement>(null);
  const id = useId();
  const [open, setOpen] = useState(false);
  const [selected, select] = useState<HTMLElement>();
  useEffect(() => {
    const section = panel.current;
    const article = section?.closest('.post-reader')?.querySelector('.post-reading-content');
    if (!section || !article) return;
    function follow(event: Event) {
      if (!(event instanceof MouseEvent) || event.defaultPrevented || event.button || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      const link = event.target instanceof Element && event.target.closest<HTMLAnchorElement>('a[href^="#"]');
      if (!link || !link.hash) return;
      const index = sources.findIndex(({ target }) => target.id && '#' + encodeURIComponent(target.id) === link.hash);
      const row = section?.querySelectorAll<HTMLElement>('li')[index];
      if (!row || !section) return;
      event.preventDefault();
      setOpen(true);
      select(sources[index].target);
      requestAnimationFrame(() => {
        row.focus({ preventScroll: true });
        const list = row.parentElement;
        if (!list) return;
        list.scrollTop += row.getBoundingClientRect().top - list.getBoundingClientRect().top - (list.clientHeight - row.offsetHeight) / 2;
      });
    }
    article.addEventListener('click', follow);
    return () => article.removeEventListener('click', follow);
  }, [sources]);
  return <div ref={panel} className="reader-section reader-sources" data-open={open || undefined}>
    <button type="button" aria-expanded={open} aria-controls={id} onClick={() => setOpen(!open)}>
      Bibliography <small>{sources.length}</small>
    </button>
    <div id={id} className="reader-fold" inert={!open}><div>
      <ol>{sources.map(({ title, url, domain, target }, index) =>
        <li key={index} tabIndex={-1} data-selected={target === selected || undefined}>
          {url ? <a href={url} target="_blank" rel="noopener noreferrer">{title}<small>{domain}</small></a> : title}
        </li>)}</ol>
    </div></div>
  </div>;
}
