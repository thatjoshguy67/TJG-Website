'use client';

import { useEffect, useId, useRef, useState, useSyncExternalStore, type CSSProperties } from 'react';
import { createPortal } from 'react-dom';
import { Link, Selected } from '@thatjoshguy/oneui-icons';
import { copyHeadingLink } from '../../lib/articleActions';
import { headingSlug } from '../../lib/headings';
import { postHeadingOffset, scrollToPostHeading } from '../../lib/postNavigation';

const DESKTOP = '(min-width: 700px)';
const HEADINGS = '.body-text :is(h1,h2,h3,h4,h5,h6)[class*="content-heading-"]';
const subscribeDesktop = (change: () => void) => {
  const media = matchMedia(DESKTOP); media.addEventListener('change', change);
  return () => media.removeEventListener('change', change);
};
const desktopSnapshot = () => matchMedia(DESKTOP).matches;
const serverSnapshot = () => false;
type Heading = { id: string; title: string; depth: number; element: HTMLElement };

/** The page's authored headings only; rich-block labels never become sections. */
function collectHeadings(root: HTMLElement): Heading[] {
  const used = new Set<string>();
  const elements = [...root.querySelectorAll<HTMLElement>(HEADINGS)].filter(element =>
    !element.closest('[data-rich-block], .rich-blog-accordion, [hidden]') && element.getClientRects().length > 0 && element.textContent?.trim());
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
  const desktop = useSyncExternalStore(subscribeDesktop, desktopSnapshot, serverSnapshot);
  const anchor = useRef<HTMLSpanElement>(null), shell = useRef<HTMLDivElement>(null), trigger = useRef<HTMLButtonElement>(null), panel = useRef<HTMLElement>(null);
  const markers = useRef<HTMLDivElement>(null);
  const [headings, setHeadings] = useState<Heading[]>([]), [active, setActive] = useState(''), [open, setOpen] = useState(false);
  const pinned = useRef(false), suppressFocus = useRef(false), closeTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const cancelJump = useRef<(() => void) | undefined>(undefined);
  const noticeTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const [copied, setCopied] = useState(''), [notice, setNotice] = useState('');
  const id = useId();

  useEffect(() => {
    const media = matchMedia(DESKTOP);
    const collapse = () => { if (!media.matches) { clearTimeout(closeTimer.current); pinned.current = false; setOpen(false); } };
    media.addEventListener('change', collapse);
    return () => media.removeEventListener('change', collapse);
  }, []);

  useEffect(() => {
    const root = anchor.current?.closest<HTMLElement>('.post-reader'); if (!root) return;
    let current: Heading[] = [], trackFrame = 0, collectFrame = 0, collected = false;
    const track = () => {
      trackFrame = 0;
      let selected: Heading | undefined = current[0];
      const offset = postHeadingOffset() + 12;
      for (const heading of current) { if (heading.element.getBoundingClientRect().top <= offset) selected = heading; else break; }
      if (window.scrollY > 0 && window.scrollY + innerHeight >= document.documentElement.scrollHeight - 2) selected = current.at(-1);
      setActive(selected?.id || '');
    };
    const scheduleTrack = () => { if (desktop && !trackFrame) trackFrame = requestAnimationFrame(track); };
    const collect = () => {
      collectFrame = 0;
      const next = collectHeadings(root);
      if (!collected || next.length !== current.length || next.some((heading, index) => {
        const old = current[index]; return heading.id !== old.id || heading.title !== old.title || heading.depth !== old.depth || heading.element !== old.element;
      })) { current = next; setHeadings(next); }
      for (const heading of next) if (!heading.element.classList.contains('post-linkable-heading')) heading.element.classList.add('post-linkable-heading');
      collected = true;
      scheduleTrack();
    };
    const observer = new MutationObserver(records => {
      if (!collectFrame && records.some(record => !(record.target instanceof Element ? record.target : record.target.parentElement)?.closest('[data-rich-block], [data-heading-link]'))) collectFrame = requestAnimationFrame(collect);
    });
    observer.observe(root, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['hidden', 'class', 'style'] });
    const resize = new ResizeObserver(scheduleTrack); resize.observe(root);
    if (desktop) window.addEventListener('scroll', scheduleTrack, { passive: true }); window.addEventListener('resize', scheduleTrack);
    collect();
    return () => { observer.disconnect(); resize.disconnect(); cancelAnimationFrame(trackFrame); cancelAnimationFrame(collectFrame); window.removeEventListener('scroll', scheduleTrack); window.removeEventListener('resize', scheduleTrack); for (const heading of current) heading.element.classList.remove('post-linkable-heading'); pinned.current = false; };
  }, [desktop]);

  useEffect(() => () => { clearTimeout(closeTimer.current); clearTimeout(noticeTimer.current); cancelJump.current?.(); }, []);
  useEffect(() => {
    const selected = markers.current?.querySelector<HTMLElement>('[data-current=true]');
    if (selected && markers.current) markers.current.scrollTop = selected.offsetTop - markers.current.clientHeight / 2 + selected.offsetHeight / 2;
  }, [active, headings]);
  useEffect(() => {
    if (!open) return;
    const selected = panel.current?.querySelector<HTMLElement>('[aria-current=location]');
    if (selected && panel.current) panel.current.scrollTop = selected.offsetTop - panel.current.clientHeight / 2 + selected.offsetHeight / 2;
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
    history.pushState(history.state, '', `#${encodeURIComponent(heading.id)}`);
    cancelJump.current = scrollToPostHeading(heading.element);
  }

  async function copy(heading: Heading) {
    clearTimeout(noticeTimer.current);
    try { await copyHeadingLink(heading.id); setCopied(heading.id); setNotice('Heading link copied'); }
    catch { setCopied(''); setNotice('Couldn’t copy the link. Copy the heading address from your browser.'); }
    noticeTimer.current = setTimeout(() => { setCopied(''); setNotice(''); }, 2400);
  }

  return <><span hidden ref={anchor} />{headings.map(heading => createPortal(<button type="button" data-heading-link className="post-heading-link" aria-label={`Copy link to ${heading.title}`} title={copied === heading.id ? 'Link copied' : 'Copy link to heading'} onClick={() => void copy(heading)}>
    {copied === heading.id ? <Selected size={18} color="currentColor" aria-hidden="true" /> : <Link size={18} color="currentColor" aria-hidden="true" />}
  </button>, heading.element, heading.id))}{headings.length ? createPortal(<span role="status" className="post-heading-link-status">{notice}</span>, document.body) : null}{desktop && headings.length >= 2 ? createPortal(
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
          const focus = () => (panel.current?.querySelector<HTMLAnchorElement>('a[aria-current=location]') || panel.current?.querySelector<HTMLAnchorElement>('a'))?.focus();
          if (panel.current && !panel.current.hidden) focus(); else requestAnimationFrame(focus);
        } }}>
        <div ref={markers} className="post-outline-markers" aria-hidden="true">{headings.map(heading => <span key={heading.id} data-current={heading.id === active || undefined} style={{ '--outline-depth': heading.depth } as CSSProperties} />)}</div>
      </button>
      <nav ref={panel} id={id} aria-label="Table of contents" className="post-outline-panel" hidden={!open} inert={!open} onKeyDown={event => {
        if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) return;
        event.preventDefault(); const links = [...event.currentTarget.querySelectorAll<HTMLAnchorElement>('a')], index = links.indexOf(document.activeElement as HTMLAnchorElement);
        const next = event.key === 'Home' ? 0 : event.key === 'End' ? links.length - 1 : (index + (event.key === 'ArrowDown' ? 1 : -1) + links.length) % links.length;
        links[next]?.focus();
      }}><ol>{headings.map(heading => <li key={heading.id} style={{ '--outline-depth': heading.depth } as CSSProperties}><a href={`#${encodeURIComponent(heading.id)}`} aria-current={heading.id === active ? 'location' : undefined}
        onClick={event => { if (!event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey && event.button === 0) { event.preventDefault(); goTo(heading); } }}>{heading.title}</a></li>)}</ol></nav>
    </div>, document.body) : null}</>;
}
