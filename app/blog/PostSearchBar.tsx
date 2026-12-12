'use client';

import SearchShortcutChip from '../components/SearchShortcutChip';

import { rankPostSections, searchWords } from '../../lib/postSearch';
import { isArticleHeading, postHeadingOffset, scrollToPostHeading } from '../../lib/postNavigation';
import { isKeyboardInput } from '../../lib/keyboard';
import { useReadingPreferences } from './useReadingPreferences';
import { useSesl } from '../components/ThemeProvider';
import { searchFab, useSearchFab } from '../../lib/searchFab';

import { useState, useEffect, useLayoutEffect, useRef, useSyncExternalStore } from 'react';

const MOBILE_QUERY = '(max-width: 699px)';
const subscribeMobile = (onChange: () => void) => { const query = window.matchMedia(MOBILE_QUERY); query.addEventListener('change', onChange); return () => query.removeEventListener('change', onChange); };
/** Matches the plate's width spring, so the nav FAB takes over once the plate is FAB-sized again. */
const FAB_HANDOFF_MS = 450;

// The original H1 sections are rendered as H2s for the page hierarchy.
// Search every content block: combined/portable posts can mount them later.
function postHeadings() {
  const visible = Array.from(document.querySelectorAll<HTMLElement>(
    '.body-text :is(h1,h2,h3,h4,h5,h6)'
  )).filter(isArticleHeading);
  const sections = visible.filter(el => el.matches('.content-heading-h1,h1'));
  return sections.length ? sections : visible.filter(el => el.tagName === 'H2');
}

function revealAnswer(target: Element | null) {
  const panel = target?.closest('.rich-blog-accordion-panel[hidden]');
  if (panel) document.getElementById(panel.getAttribute('aria-labelledby') || '')?.click();
}

function searchable(element: HTMLElement | null) {
  if (!element || element.closest('script,style,textarea,input,button:not([data-accordion-trigger]),[aria-hidden=true],svg,[hidden]:not(.rich-blog-accordion-panel)')) return false;
  return Boolean(element.closest('.rich-blog-accordion-panel[hidden]') || element.getClientRects().length);
}

export default function PostSearchBar({ enabledByDefault = true }: { enabledByDefault?: boolean }) {
  const sesl = useSesl();
  const { hasSavedPreferences } = useReadingPreferences();
  const [searchQuery, setSearchQuery] = useState('');
  const [matches, setMatches] = useState<Range[]>([]);
  const matchCount = matches.length;
  const [matchIndex, setMatchIndex] = useState(0);
  const [results, setResults] = useState<{ title: string; excerpt: string; target: HTMLElement }[]>([]);
  const [activeResult, setActiveResult] = useState(0);
  const [resultsQuery, setResultsQuery] = useState('');
  const positionerRef = useRef<HTMLDivElement>(null);
  const cancelJump = useRef<(() => void) | null>(null);
  useEffect(() => () => cancelJump.current?.(), []);

  function scrollToHeading(target: HTMLElement | null, fallback = 0) {
    cancelJump.current?.();
    cancelJump.current = scrollToPostHeading(target, fallback);
  }
  function goToResult(index: number) {
    const result = results[index];
    if (!result) return;
    inputRef.current?.blur();
    revealAnswer(result.target);
    requestAnimationFrame(() => scrollToHeading(result.target));
  }
  const inputRef = useRef<HTMLInputElement>(null);
  const anchorRef = useRef<HTMLDivElement>(null);
  const searchBarRef = useRef<HTMLDivElement>(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [mobileOpening, setMobileOpening] = useState(false);
  const [searchFocused, setSearchFocused] = useState(false);
  const [shortcutOpen, setShortcutOpen] = useState(false);
  const resultsVisible = searchFocused && searchQuery.trim().length > 0 && resultsQuery === searchQuery;

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.isComposing || event.repeat) return;
      if ((event.metaKey || event.ctrlKey) && !event.altKey && !event.shiftKey && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        if (inputRef.current && document.activeElement === inputRef.current) {
          inputRef.current.blur();
          setShortcutOpen(false);
          return;
        }
        setShortcutOpen(true);
        if (window.matchMedia('(max-width: 699px)').matches) {
          setMobileOpen(true);
          setMobileOpening(true);
        } else {
          inputRef.current?.focus();
          inputRef.current?.select();
        }
        return;
      }
      if (event.metaKey || event.ctrlKey || event.altKey || event.shiftKey || isKeyboardInput(event.target)) return;
      if (event.key !== '[' && event.key !== ']') return;
      const headings = postHeadings();
      const offset = postHeadingOffset();
      const heading = event.key === ']'
        ? headings.find(el => el.getBoundingClientRect().top > offset + 12)
        : headings.reverse().find(el => el.getBoundingClientRect().top < offset - 12);
      event.preventDefault();
      const top = heading
        ? window.scrollY + heading.getBoundingClientRect().top - offset
        : event.key === '[' ? 0 : document.documentElement.scrollHeight;
      window.scrollTo({ top, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    if (!shortcutOpen) return;
    if (window.matchMedia('(max-width: 699px)').matches) {
      setMobileOpen(true);
      setMobileOpening(true);
    } else { inputRef.current?.focus(); inputRef.current?.select(); }
  }, [shortcutOpen]);

  useLayoutEffect(() => {
    if (!mobileOpen) return;
    const bar = searchBarRef.current;
    if (!bar) return;
    let cancelled = false;
    const dismiss = () => { setMobileOpen(false); setMobileOpening(false); setShortcutOpen(false); };
    const onPointerDown = (event: PointerEvent) => {
      if (event.target instanceof Node && !positionerRef.current?.contains(event.target)) dismiss();
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') { event.preventDefault(); dismiss(); }
    };
    document.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    const focusAfterExpansion = async () => {
      // Read layout to start the CSS transition before checking its completion.
      // Recheck after cancellation: rotating/resizing can replace a transition.
      while (!cancelled) {
        void bar.offsetWidth;
        const animations = bar.getAnimations().filter(animation =>
          animation.playState !== 'finished' && animation instanceof CSSTransition &&
          ['width', 'padding-left', 'padding-right', 'column-gap'].includes(animation.transitionProperty));
        if (!animations.length) break;
        await Promise.allSettled(animations.map(animation => animation.finished));
      }
      if (cancelled) return;
      setMobileOpening(false);
      inputRef.current?.focus({ preventScroll: true });
    };
    void focusAfterExpansion();
    return () => {
      cancelled = true;
      document.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [mobileOpen]);


  useEffect(() => {
    if (!CSS.highlights) return;
    const style = document.createElement('style');
    // SESL find marks matches white on blue at 60% (search_stt highlight roles).
    style.textContent = sesl
      ? '::highlight(post-search) { color: #fcfcff; background-color: #387aff99; } ::highlight(post-search-active) { color: #fcfcff; background-color: #387aff; }'
      : '::highlight(post-search) { color: #111; background-color: #ffe066; }';
    document.head.append(style);
    return () => style.remove();
  }, [sesl]);

  // CSS ranges leave React-owned text nodes intact, including during rerenders.
  useEffect(() => {
    const rebuild = () => {
      CSS.highlights?.delete('post-search');
      const query = searchQuery.trim().toLocaleLowerCase();
      if (!query) { setMatches([]); setMatchIndex(0); setResults([]); setResultsQuery(searchQuery); return; }
      const sections: { title: string; text: string; target: HTMLElement }[] = [];
      document.querySelectorAll<HTMLElement>('.body-text').forEach(root => {
        if (root.parentElement?.closest('.body-text') || !root.getClientRects().length) return;
        let section = { title: 'Introduction', text: '', target: root };
        root.querySelectorAll<HTMLElement>('h1,h2,h3,h4,h5,h6,p,li,figcaption,td,th,.rich-blog-accordion-panel').forEach(element => {
          if (!searchable(element)) return;
          if (element.matches('.rich-blog-accordion-panel')) {
            const trigger = document.getElementById(element.getAttribute('aria-labelledby') || '');
            sections.push({title:trigger?.textContent?.trim() || section.title, text:element.textContent || '', target:element});
            return;
          }
          if (/^H[1-6]$/.test(element.tagName)) {
            if (!isArticleHeading(element)) return;
            if (section.text.trim()) sections.push(section);
            section = { title: element.textContent?.trim() || 'Section', text: '', target: element };
          } else if (!element.parentElement?.closest('p,li,td')) {
            section.text += ' ' + (element.textContent || '');
          }
        });
        if (section.text.trim()) sections.push(section);
      });
      const terms = new Set(searchWords(query));
      setResults(rankPostSections(sections, query).map(({ index }) => {
        const section = sections[index];
        const sentences = section.text.split(/(?<=[.!?])\s+/);
        const best = sentences.map(text => ({ text, score: searchWords(text).filter(word => terms.has(word)).length }))
          .sort((a, b) => b.score - a.score)[0]?.text.trim() || section.text.trim();
        return { title: section.title, target: section.target, excerpt: best.length > 180 ? best.slice(0, 177) + '…' : best };
      }));
      setActiveResult(0);
      setResultsQuery(searchQuery);
      const ranges: Range[] = [];
      document.querySelectorAll('.body-text').forEach(root => {
        if (root.parentElement?.closest('.body-text') || !root.getClientRects().length) return;
        const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
          acceptNode: node => searchable(node.parentElement) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT,
        });
        let node: Node | null;
        while ((node = walker.nextNode()) && ranges.length < 10000) {
          const text = node.textContent?.toLocaleLowerCase() || '';
          for (let start = text.indexOf(query); start !== -1 && ranges.length < 10000; start = text.indexOf(query, start + query.length)) {
            const range = document.createRange(); range.setStart(node, start); range.setEnd(node, start + query.length); ranges.push(range);
          }
        }
      });
      if (typeof Highlight !== 'undefined' && CSS.highlights) CSS.highlights.set('post-search', new Highlight(...ranges));
      setMatches(ranges);
      setMatchIndex(0);
    };
    let timer = setTimeout(rebuild, 200);
    const observer = new MutationObserver(records => {
      if (!records.some(record => {
        const el = record.target instanceof Element ? record.target : record.target.parentElement;
        return !el?.closest('.recharts-wrapper,[data-heading-link]');
      })) return;
      clearTimeout(timer);
      timer = setTimeout(rebuild, 100);
    });
    if (searchQuery.trim()) document.querySelectorAll('.post-reading-content, .body-text').forEach(root =>
      observer.observe(root, {childList:true,characterData:true,subtree:true}));
    return () => { observer.disconnect(); clearTimeout(timer); CSS.highlights?.delete('post-search'); };
  }, [searchQuery]);

  // SESL find: one active occurrence in solid blue; previous/next wrap around.
  useEffect(() => {
    const range = matches[matchIndex];
    if (!sesl || !matchCount || !range || typeof Highlight === 'undefined' || !CSS.highlights) return;
    CSS.highlights.set('post-search-active', new Highlight(range));
    return () => { CSS.highlights?.delete('post-search-active'); };
  }, [sesl, matches, matchCount, matchIndex]);
  const stepMatch = (direction: 1 | -1) => {
    const count = matches.length;
    if (!count) return;
    const next = (matchIndex + direction + count) % count;
    setMatchIndex(next);
    const range = matches[next];
    revealAnswer(range.startContainer.parentElement);
    requestAnimationFrame(() => {
      if (!range.startContainer.isConnected) return;
      const rect = range.getBoundingClientRect();
      const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      window.scrollTo({ top: window.scrollY + rect.top - window.innerHeight / 3, behavior: reduce ? 'auto' : 'smooth' });
    });
  };


  const visible = enabledByDefault || hasSavedPreferences || shortcutOpen;

  // On SESL mobile the nav's persistent search FAB is the entry point; this plate grows out of it.
  const mobile = useSyncExternalStore(subscribeMobile, () => window.matchMedia(MOBILE_QUERY).matches, () => false);
  const fabMode = sesl && mobile;
  const { open: fabOpen } = useSearchFab();
  useEffect(() => {
    if (!fabMode) return;
    if (!visible) return searchFab.suppress();
    // Focus inside the FAB tap: mobile keyboards only open from a user gesture, and the plate shows
    // its editing state from the first frame instead of switching once it has finished growing.
    return searchFab.register(() => { setMobileOpen(true); setMobileOpening(true); inputRef.current?.focus({ preventScroll: true }); });
  }, [fabMode, visible]);
  useEffect(() => {
    if (fabMode && mobileOpen) searchFab.open();
  }, [fabMode, mobileOpen]);
  useEffect(() => {
    if (!fabMode || mobileOpen || !fabOpen) return;
    searchFab.startClosing();
    const timer = setTimeout(() => searchFab.close(), FAB_HANDOFF_MS);
    return () => clearTimeout(timer);
  }, [fabMode, mobileOpen, fabOpen]);

  useLayoutEffect(() => {
    const anchor = anchorRef.current;
    const viewport = window.visualViewport;
    if (!anchor || !viewport) return;
    let frame = 0;
    const update = () => {
      frame = 0;
      // Mobile keyboards can resize/pan only the visual viewport, leaving fixed
      // elements anchored behind them. Layout-resizing browsers need no lift.
      const bottom = Math.max(0, window.innerHeight - viewport.height - viewport.offsetTop);
      anchor.style.setProperty('--post-search-viewport-bottom', `${bottom}px`);
      anchor.style.setProperty('--post-search-visible-height', `${viewport.height}px`);
    };
    const schedule = () => { if (!frame) frame = requestAnimationFrame(update); };
    update();
    viewport.addEventListener('resize', schedule);
    viewport.addEventListener('scroll', schedule);
    window.addEventListener('resize', schedule);
    return () => {
      cancelAnimationFrame(frame);
      viewport.removeEventListener('resize', schedule);
      viewport.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
    };
  }, [visible]);

  if (!visible) return null;

  return (
    <>
      <div ref={anchorRef} className="post-search-anchor" data-shortcut-open={shortcutOpen}
        data-fab-handoff={fabMode ? (fabOpen ? 'open' : 'closed') : undefined}>
        <div ref={positionerRef} className="post-search-positioner">
          <div className="post-search-field" data-mobile-open={mobileOpen} data-mobile-opening={mobileOpening}>
            {resultsVisible && <div className="post-search-results">
              <div className="post-search-results-title" role="status">{results.length ? 'Relevant sections' : 'No matching sections. Try another word or topic.'}</div>
              <div id="post-search-results" role="listbox" aria-label="Matching sections">
                {results.map((result, index) => <button key={index} type="button" role="option"
                  id={`post-search-result-${index}`} aria-selected={index === activeResult}
                  onPointerDown={event => event.preventDefault()}
                  onClick={() => goToResult(index)} tabIndex={-1}>
                  <strong>{result.title}</strong><span>{result.excerpt}</span>
                </button>)}
              </div>
            </div>}
            <div
              ref={searchBarRef}
              className="post-search-bar"
              style={{ backdropFilter: 'var(--post-search-backdrop, blur(24px))', WebkitBackdropFilter: 'var(--post-search-backdrop, blur(24px))' }}
            >
              {/* Search icon */}
              <svg
                className="post-search-icon"
                viewBox="0 0 24 24"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path
                  d="M10.4131 3.4541C14.2501 3.4541 17.3711 6.57421 17.3711 10.4111C17.3711 12.0663 16.7893 13.5876 15.8213 14.7842L15.7275 14.9014L15.833 15.0068L20.375 19.5498C20.6025 19.7766 20.603 20.146 20.375 20.374V20.375C20.2618 20.4889 20.1126 20.5459 19.9629 20.5459C19.8134 20.5458 19.6649 20.4887 19.5518 20.375L15.0078 15.8311L14.9014 15.7256L14.7852 15.8193C13.5895 16.7874 12.0673 17.3701 10.4131 17.3701C6.57617 17.3701 3.45509 14.2481 3.45508 10.4111C3.45508 6.57421 6.5761 3.4541 10.4131 3.4541ZM10.4131 4.62012C7.21908 4.62012 4.62109 7.21705 4.62109 10.4111C4.62111 13.6051 7.21901 16.2041 10.4131 16.2041C13.6072 16.2041 16.2051 13.6051 16.2051 10.4111C16.2051 7.21705 13.6071 4.62012 10.4131 4.62012Z"
                  fill="currentColor"
                  stroke="currentColor"
                  strokeWidth="0.333333"
                />
              </svg>

              {/* Input */}
              <input
                ref={inputRef}
                type="text"
                className="post-search-input"
                tabIndex={mobileOpening ? -1 : undefined}
                placeholder={sesl ? 'What are you looking for?' : 'Search…'}
                aria-label="Search in post"
                aria-keyshortcuts="Meta+k Control+k"
                title="Search in post"
                role="combobox"
                aria-autocomplete="list"
                aria-expanded={resultsVisible && results.length > 0}
                aria-controls={resultsVisible ? 'post-search-results' : undefined}
                aria-activedescendant={resultsVisible && results.length ? `post-search-result-${activeResult}` : undefined}
                onKeyDown={event => {
                  if (event.nativeEvent.isComposing) return;
                  if (resultsVisible && results.length && ['ArrowDown', 'ArrowUp', 'Enter'].includes(event.key)) {
                    event.preventDefault();
                    if (event.key === 'Enter') goToResult(activeResult);
                    else setActiveResult(index => (index + (event.key === 'ArrowDown' ? 1 : -1) + results.length) % results.length);
                  }
                  if (event.key === 'Escape') {
                    event.preventDefault();
                    setShortcutOpen(false);
                    inputRef.current?.blur();
                  }
                }}
                onFocus={() => setSearchFocused(true)}
                onBlur={() => { setSearchFocused(false); setShortcutOpen(false); setMobileOpen(false); setMobileOpening(false); }}
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value.slice(0, 200))}
              />
              <SearchShortcutChip focused={searchFocused} />

              {/* Match count */}
              {sesl && searchQuery && matchCount > 0 ? (
                <span className="post-search-find" role="group" aria-label="Matches">
                  <span className="post-search-find-count" role="status">{matchIndex + 1} of {matchCount}</span>
                  <span className="post-search-find-divider" aria-hidden="true" />
                  {([-1, 1] as const).map(direction => (
                    <button key={direction} type="button" className="post-search-find-step"
                      aria-label={direction < 0 ? 'Previous match' : 'Next match'}
                      onMouseDown={event => event.preventDefault()} onClick={() => stepMatch(direction)}>
                      <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true" style={{ rotate: direction < 0 ? '0deg' : '180deg' }}>
                        <path d="M6.5 14.5 12 9l5.5 5.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    </button>
                  ))}
                </span>
              ) : searchFocused && searchQuery && matchCount > 0 && (
                <span className="post-search-match-badge" title="Exact phrase matches">{matchCount}</span>
              )}

              {/* Clear */}
              {searchQuery && (
                <button
                  className="post-search-clear"
                  onClick={() => {
                    setSearchQuery('');
                    inputRef.current?.focus();
                  }}
                  aria-label="Clear search"
                >
                  <svg
                    width="14"
                    height="14"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                  >
                    <line x1="18" y1="6" x2="6" y2="18" />
                    <line x1="6" y1="6" x2="18" y2="18" />
                  </svg>
                </button>
              )}

            </div>
          </div>
          <button
            type="button"
            className="post-search-open"
            aria-label="Open post search"
            aria-expanded={mobileOpen || searchFocused}
            onClick={() => { setMobileOpen(true); setMobileOpening(true); }}
          />
        </div>
      </div>
    </>
  );
}
