'use client';

import { memo, useEffect, useMemo, useId, useRef, useState, useSyncExternalStore, type CSSProperties, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { ArrowRight, Link, Selected } from '@thatjoshguy/oneui-icons';
import { copyHeadingLink } from '../../lib/articleActions';
import { headingSlug } from '../../lib/headings';
import { isArticleHeading, postHeadingOffset, scrollToPostHeading } from '../../lib/postNavigation';
import { collectExtras, ReaderMedia, ReaderResources, type Extras } from './ReaderExtras';
import Bibliography, { collectSources, type Source } from './ReaderBibliography';

const ReaderBibliography = memo(Bibliography);
const WIDE = '(min-width: 1030px)';
const DESKTOP = '(min-width: 700px)';
const HEADINGS = '.body-text :is(h1,h2,h3,h4,h5,h6)[class*="content-heading-"]';
const subscribe = (query: string) => (change: () => void) => {
  const media = matchMedia(query); media.addEventListener('change', change);
  return () => media.removeEventListener('change', change);
};
const subscribeDesktop = subscribe(DESKTOP), subscribeWide = subscribe(WIDE);
const wideSnapshot = () => matchMedia(WIDE).matches;
const desktopSnapshot = () => matchMedia(DESKTOP).matches;
const serverSnapshot = () => false;
type Heading = { id: string; title: string; depth: number; element: HTMLElement };
type OutlineNode = Heading & { children: OutlineNode[] };

function outlineTree(headings: Heading[]) {
  const roots: OutlineNode[] = [], parents: OutlineNode[] = [];
  for (const heading of headings) {
    const node = { ...heading, children: [] };
    while (parents.length && parents.at(-1)!.depth >= heading.depth) parents.pop();
    (parents.at(-1)?.children || roots).push(node);
    parents.push(node);
  }
  return roots;
}

/** The page's authored headings only; rich-block labels never become sections. */
function collectHeadings(root: HTMLElement): Heading[] {
  const used = new Set<string>();
  const elements = [...root.querySelectorAll<HTMLElement>(HEADINGS)].filter(isArticleHeading);
  const base = Math.min(...elements.map(element => Number(element.tagName[1])));
  return elements.map(element => {
    const title = element.textContent!.trim(), original = element.id || headingSlug(title);
    let id = original, suffix = 2;
    while (used.has(id) || (document.getElementById(id) && document.getElementById(id) !== element)) id = `${original}-${suffix++}`;
    used.add(id); if (element.id !== id) element.id = id;
    return { id, title, depth: Math.min(3, Number(element.tagName[1]) - base), element };
  });
}

export default function PostOutline() {
  const [extras, setExtras] = useState<Extras>({ resources: [], images: [] });
  const desktop = useSyncExternalStore(subscribeDesktop, desktopSnapshot, serverSnapshot);
  const wide = useSyncExternalStore(subscribeWide, wideSnapshot, serverSnapshot);
  const [sources, setSources] = useState<Source[]>([]);
  const [expandedContents, setExpandedContents] = useState(true);
  const contents = useRef<HTMLDivElement>(null);
  const anchor = useRef<HTMLSpanElement>(null), shell = useRef<HTMLDivElement>(null), trigger = useRef<HTMLButtonElement>(null), panel = useRef<HTMLElement>(null);
  const markers = useRef<HTMLDivElement>(null);
  const panelScroll = useRef<HTMLDivElement>(null);
  const [headings, setHeadings] = useState<Heading[]>([]), [active, setActive] = useState(''), [open, setOpen] = useState(false);
  const pinned = useRef(false), suppressFocus = useRef(false), closeTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const cancelJump = useRef<(() => void) | undefined>(undefined);
  const [expansion, setExpansion] = useState<{ active: string; overrides: Record<string, boolean> }>({ active: '', overrides: {} });
  const id = useId();
  const tree = useMemo(() => outlineTree(headings), [headings]);
  const activePath = new Set<string>();
  let depth = Infinity;
  for (let index = headings.findIndex(heading => heading.id === active); index >= 0; index--) {
    const heading = headings[index];
    if (heading.depth < depth) { activePath.add(heading.id); depth = heading.depth; }
  }

  useEffect(() => {
    const media = matchMedia(DESKTOP);
    const collapse = () => { if (!media.matches || wideSnapshot()) { clearTimeout(closeTimer.current); pinned.current = false; setOpen(false); } };
    const large = matchMedia(WIDE);
    large.addEventListener('change', collapse);
    media.addEventListener('change', collapse);
    return () => { media.removeEventListener('change', collapse); large.removeEventListener('change', collapse); };
  }, []);

  useEffect(() => {
    const root = anchor.current?.closest<HTMLElement>('.post-reader'); if (!root) return;
    const layout = anchor.current?.closest('.post-reading-layout') || root;
    let current: Heading[] = [], trackFrame = 0, collectFrame = 0, collected = false;
    let lastY = window.scrollY, lastTime = performance.now(), settleTimer = 0;
    const track = () => {
      trackFrame = 0;
      // Do not expand every intermediate branch during a fling or long jump.
      // Keep normal reading frame-synchronous and always resolve the landing.
      const now = performance.now(), y = window.scrollY;
      const movingFast = Math.abs(y - lastY) > Math.max(48, (now - lastTime) * 3);
      lastY = y;
      lastTime = now;
      clearTimeout(settleTimer);
      if (movingFast) {
        settleTimer = window.setTimeout(scheduleTrack, 90);
        return;
      }
      let selected: Heading | undefined = current[0];
      const offset = postHeadingOffset() + 12;
      // Authored headings follow document order. Probe only the headings
      // needed to find the last one above the reading line.
      let low = 0, high = current.length;
      while (low < high) {
        const middle = (low + high) >>> 1;
        if (current[middle].element.getBoundingClientRect().top <= offset) {
          selected = current[middle];
          low = middle + 1;
        } else high = middle;
      }
      if (window.scrollY > 0 && window.scrollY + innerHeight >= document.documentElement.scrollHeight - 2) {
        // Several final sections can share one scroll position. Honour an explicit jump.
        const focused = current.find(heading => heading.element === document.activeElement);
        selected = focused && focused.element.getBoundingClientRect().top >= offset - 14 ? focused : current.at(-1);
      }
      setActive(selected?.id || '');
    };
    const scheduleTrack = () => { if (desktop && !trackFrame) trackFrame = requestAnimationFrame(track); };
    const collect = () => {
      collectFrame = 0;
      const article = root.querySelector<HTMLElement>('.post-reading-content') || root;
      const next = collectHeadings(article);
      if (wide) {
        const entries = collectSources(article);
        const extra = collectExtras(article, entries);
        setExtras(previous => ({
          resources: previous.resources.length === extra.resources.length && extra.resources.every((link, i) =>
            link.href === previous.resources[i].href && link.title === previous.resources[i].title && link.download === previous.resources[i].download
          ) ? previous.resources : extra.resources,
          images: previous.images.length === extra.images.length && extra.images.every((image, i) =>
            image === previous.images[i]) ? previous.images : extra.images,
        }));
        setSources(previous => entries.length === previous.length && entries.every((entry, i) =>
          entry.target === previous[i].target && entry.title === previous[i].title && entry.url === previous[i].url
        ) ? previous : entries);
      }
      if (!collected || next.length !== current.length || next.some((heading, index) => {
        const old = current[index]; return heading.id !== old.id || heading.title !== old.title || heading.depth !== old.depth || heading.element !== old.element;
      })) { current = next; setHeadings(next); }
      for (const heading of next) if (!heading.element.classList.contains('post-linkable-heading')) heading.element.classList.add('post-linkable-heading');
      collected = true;
      scheduleTrack();
    };
    const observer = new MutationObserver(records => {
      if (collectFrame) return;
      const changed = records.some(record => {
        const target = record.target instanceof Element ? record.target : record.target.parentElement;
        if (!target || target.closest('[data-rich-block], [data-heading-link], .reader-sidebar')) return false;
        return record.type !== 'attributes' || target.matches('h1,h2,h3,h4,h5,h6') ||
          target.querySelector('h1,h2,h3,h4,h5,h6') !== null;
      });
      if (changed) collectFrame = requestAnimationFrame(collect);
    });
    observer.observe(layout, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['hidden', 'class', 'style'] });
    const resize = new ResizeObserver(scheduleTrack); resize.observe(root);
    if (desktop) window.addEventListener('scroll', scheduleTrack, { passive: true }); window.addEventListener('resize', scheduleTrack);
    collect();
    return () => { observer.disconnect(); resize.disconnect(); clearTimeout(settleTimer); cancelAnimationFrame(trackFrame); cancelAnimationFrame(collectFrame); window.removeEventListener('scroll', scheduleTrack); window.removeEventListener('resize', scheduleTrack); for (const heading of current) heading.element.classList.remove('post-linkable-heading'); pinned.current = false; };
  }, [desktop, wide]);

  useEffect(() => {
    const list = contents.current;
    if (!list) return;
    const reveal = () => {
      const row = list.querySelector<HTMLElement>('[aria-current=location]');
      if (!row || list.contains(document.activeElement) || row.closest('[inert]')) return;
      const bounds = list.getBoundingClientRect(), rect = row.getBoundingClientRect();
      if (rect.top < bounds.top || rect.bottom > bounds.bottom) {
        list.scrollBy({
          top: rect.top - bounds.top - (list.clientHeight - rect.height) / 2,
          behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
        });
      }
    };
    reveal();
    const settled = (event: TransitionEvent) => { if (event.propertyName === 'grid-template-rows') reveal(); };
    list.addEventListener('transitionend', settled);
    return () => list.removeEventListener('transitionend', settled);
  }, [active, wide, headings, expandedContents]);

  useEffect(() => () => { clearTimeout(closeTimer.current); cancelJump.current?.(); }, []);
  useEffect(() => {
    const selected = markers.current?.querySelector<HTMLElement>('[data-current=true]');
    if (selected && markers.current) markers.current.scrollTop = selected.offsetTop - markers.current.clientHeight / 2 + selected.offsetHeight / 2;
  }, [active, headings]);
  useEffect(() => {
    if (!open) return;
    const selected = panel.current?.querySelector<HTMLElement>('[aria-current=location]');
    if (selected?.getClientRects().length && panelScroll.current) panelScroll.current.scrollTop += selected.getBoundingClientRect().top - panelScroll.current.getBoundingClientRect().top - panelScroll.current.clientHeight / 2 + selected.offsetHeight / 2;
    const outside = (event: PointerEvent) => { if (!shell.current?.contains(event.target as Node)) { setOpen(false); pinned.current = false; } };
    document.addEventListener('pointerdown', outside);
    return () => document.removeEventListener('pointerdown', outside);
  }, [open]);

  function close(restore = false) {
    clearTimeout(closeTimer.current); pinned.current = false; setOpen(false);
    if (restore && document.activeElement !== trigger.current) { suppressFocus.current = true; trigger.current?.focus({ preventScroll: true }); }
  }
  function goTo(heading: Heading) {
    close(); cancelJump.current?.();
    if (!heading.element.hasAttribute('tabindex')) {
      heading.element.tabIndex = -1;
      heading.element.addEventListener('blur', () => heading.element.removeAttribute('tabindex'), { once: true });
    }
    heading.element.focus({ preventScroll: true });
    setActive(heading.id);
    history.pushState(history.state, '', `#${encodeURIComponent(heading.id)}`);
    cancelJump.current = scrollToPostHeading(heading.element);
  }

  function renderNode(node: OutlineNode, level: number): ReactNode {
    const expanded = expansion.active === active && node.id in expansion.overrides ? expansion.overrides[node.id] : activePath.has(node.id);
    const childrenId = `${id}-${node.id}`;
    return <li key={node.id} style={{ '--outline-level': level } as CSSProperties}>
      <div className="post-outline-row" data-current={node.id === active || undefined}><a href={`#${encodeURIComponent(node.id)}`} title={node.title} aria-current={node.id === active ? 'location' : undefined}
        onClick={event => { if (!event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey && event.button === 0) { event.preventDefault(); goTo(node); } }}><span className="post-outline-title">{node.title}</span></a>
        {node.children.length ? <button type="button" className="post-outline-expand" aria-label={`${expanded ? 'Collapse' : 'Expand'} ${node.title}`} aria-expanded={expanded} aria-controls={childrenId}
          onClick={() => setExpansion(current => ({ active, overrides: { ...(current.active === active ? current.overrides : {}), [node.id]: !expanded } }))}><ArrowRight data-icon-motion="next" size={16} color="currentColor" aria-hidden="true" /></button> : null}
      </div>
      {node.children.length > 0 && (wide
        ? <div className="reader-branch" id={childrenId} inert={!expanded}>
            <ol>{node.children.map(child => renderNode(child, level + 1))}</ol>
          </div>
        : <ol id={childrenId} hidden={!expanded}>{node.children.map(child => renderNode(child, level + 1))}</ol>)}
    </li>;
  }

  const sidebar = wide && (headings.length >= 2 || sources.length > 0 || extras.resources.length > 0 || extras.images.length > 0);
  return <><span hidden ref={anchor} data-has-outline={desktop && headings.length >= 2 || undefined} /><HeadingLinks headings={headings} />{sidebar ? (
    <aside className="reader-sidebar" aria-label="Article navigation">
      {headings.length >= 2 && <div className="reader-section" data-open={expandedContents || undefined}>
        <button type="button" aria-expanded={expandedContents} aria-controls={id} onClick={() => setExpandedContents(!expandedContents)}>On this page</button>
        <div id={id} className="reader-fold" inert={!expandedContents}>
        <nav className="post-outline-panel" aria-label="Table of contents">
          <div ref={contents} className="post-outline-scroll"><ol>{tree.map(node => renderNode(node, 0))}</ol></div>
        </nav>
        </div>
      </div>}
      {sources.length > 0 && <ReaderBibliography sources={sources} />}
      {extras.resources.length > 0 && <ReaderResources links={extras.resources} />}
      {extras.images.length > 0 && <ReaderMedia images={extras.images} />}
    </aside>
  ) : desktop && headings.length >= 2 ? createPortal(
    <div ref={shell} className="post-outline" data-open={open || undefined}
      onPointerEnter={event => { if (event.pointerType === 'mouse') { clearTimeout(closeTimer.current); setOpen(true); } }}
      onPointerLeave={() => { if (!pinned.current && !shell.current?.contains(document.activeElement)) closeTimer.current = setTimeout(() => setOpen(false), 160); }}
      onFocusCapture={() => { clearTimeout(closeTimer.current); if (suppressFocus.current) suppressFocus.current = false; else setOpen(true); }}
      onBlurCapture={event => { if (!event.currentTarget.contains(event.relatedTarget)) close(); }}
      onKeyDown={event => { if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); close(true); } }}>
      <button ref={trigger} type="button" className="post-outline-trigger" aria-label="Table of contents" aria-expanded={open} aria-controls={open ? id : undefined}
        onClick={() => { pinned.current = !pinned.current; if (pinned.current) setOpen(true); else close(); }}
        onKeyDown={event => { if (event.key === 'ArrowDown') {
          event.preventDefault(); setOpen(true);
          const focus = () => {
            const links = [...panel.current?.querySelectorAll<HTMLAnchorElement>('a') || []].filter(link => link.getClientRects().length);
            (links.find(link => link.getAttribute('aria-current') === 'location') || links[0])?.focus();
          };
          if (panel.current && !panel.current.hidden) focus(); else requestAnimationFrame(focus);
        } }}>
        <div ref={markers} className="post-outline-markers" aria-hidden="true">{headings.map(heading => <span key={heading.id} data-current={heading.id === active || undefined} style={{ '--outline-depth': heading.depth } as CSSProperties} />)}</div>
      </button>
      <nav ref={panel} id={id} aria-label="Table of contents" className="post-outline-panel ui-surface-floating" hidden={!open} inert={!open} onKeyDown={event => {
        if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) return;
        event.preventDefault(); const links = [...event.currentTarget.querySelectorAll<HTMLElement>('a, button')].filter(element => element.getClientRects().length), index = links.indexOf(document.activeElement as HTMLElement);
        const next = event.key === 'Home' ? 0 : event.key === 'End' ? links.length - 1 : (index + (event.key === 'ArrowDown' ? 1 : -1) + links.length) % links.length;
        links[next]?.focus();
      }}><div ref={panelScroll} className="post-outline-scroll"><ol>{tree.map(node => renderNode(node, 0))}</ol></div></nav>
    </div>, document.body) : null}</>;
}

// Copy controls are independent of scroll position. Keep the portals mounted
// without reconciling every heading whenever the active section changes.
const HeadingLinks = memo(function HeadingLinks({ headings }: { headings: Heading[] }) {
  const noticeTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const [copied, setCopied] = useState(''), [notice, setNotice] = useState('');
  useEffect(() => () => clearTimeout(noticeTimer.current), []);

  async function copy(heading: Heading) {
    clearTimeout(noticeTimer.current);
    try { await copyHeadingLink(heading.id); setCopied(heading.id); setNotice('Heading link copied'); }
    catch { setCopied(''); setNotice('Couldn’t copy the link. Copy the heading address from your browser.'); }
    noticeTimer.current = setTimeout(() => { setCopied(''); setNotice(''); }, 2400);
  }

  return <>{headings.map(heading => createPortal(<button type="button" data-heading-link className="post-heading-link" aria-label={`Copy link to ${heading.title}`} title={copied === heading.id ? 'Link copied' : 'Copy link to heading'} onClick={() => void copy(heading)}>
    {copied === heading.id ? <Selected size={18} color="currentColor" aria-hidden="true" /> : <Link data-icon-motion="link" size={18} color="currentColor" aria-hidden="true" />}
  </button>, heading.element, heading.id))}{headings.length ? createPortal(<span role="status" className="post-heading-link-status">{notice}</span>, document.body) : null}</>;
});
