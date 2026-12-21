'use client';

import SearchPlate from '../components/ui/SearchPlate';
import { rankPostSections, searchWords } from '../../lib/postSearch';
import { isArticleHeading, postHeadingOffset, scrollToPostHeading } from '../../lib/postNavigation';
import { isKeyboardInput } from '../../lib/keyboard';
import { useReadingPreferences } from './useReadingPreferences';
import { useFlexEffects, useSesl } from '../components/ThemeProvider';
import { searchMatches } from '../components/SearchMatches';

import { useState, useEffect, useLayoutEffect, useRef } from 'react';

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
  const flexEffects = useFlexEffects();
  const { hasSavedPreferences } = useReadingPreferences();
  const [searchQuery, setSearchQuery] = useState('');
  const [matches, setMatches] = useState<Range[]>([]);
  const matchCount = matches.length;
  const [matchIndex, setMatchIndex] = useState(0);
  const [results, setResults] = useState<{ title: string; excerpt: string; target: HTMLElement }[]>([]);
  const [activeResult, setActiveResult] = useState(0);
  const [resultsQuery, setResultsQuery] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);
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
  const [searchFocused, setSearchFocused] = useState(false);
  const popup = useRef<HTMLDivElement>(null);
  const resultsVisible = searchFocused && searchQuery.trim().length > 0 && resultsQuery === searchQuery;

  // Keep keyboard navigation inside the popup. scrollIntoView would also
  // move the article behind it on mobile.
  useLayoutEffect(() => {
    const panel = popup.current;
    if (!resultsVisible || !panel) return;
    const option = panel.querySelector<HTMLElement>('[aria-selected="true"]');
    if (!option || activeResult === 0) {
      panel.scrollTop = 0;
      return;
    }
    const bounds = panel.getBoundingClientRect();
    const item = option.getBoundingClientRect();
    if (item.top < bounds.top) panel.scrollTop += item.top - bounds.top;
    else if (item.bottom > bounds.bottom) panel.scrollTop += item.bottom - bounds.bottom;
  }, [activeResult, resultsVisible, results]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.isComposing || event.repeat) return;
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
      const visibility = new WeakMap<HTMLElement, boolean>();
      document.querySelectorAll('.body-text').forEach(root => {
        if (root.parentElement?.closest('.body-text') || !root.getClientRects().length) return;
        const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
          acceptNode: node => {
            const parent = node.parentElement;
            if (!parent) return NodeFilter.FILTER_REJECT;
            if (!visibility.has(parent)) visibility.set(parent, searchable(parent));
            return visibility.get(parent) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT;
          },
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

  return (
    <SearchPlate enabled={enabledByDefault || hasSavedPreferences} label="Search in post"
      placeholder={sesl ? 'What are you looking for?' : 'Search…'}
      value={searchQuery} onChange={value => setSearchQuery(value.slice(0, 200))}
      inputRef={inputRef}
      inputProps={{
        role: 'combobox',
        'aria-autocomplete': 'list',
        'aria-expanded': resultsVisible && results.length > 0,
        'aria-controls': resultsVisible ? 'post-search-results' : undefined,
        'aria-activedescendant': resultsVisible && results.length ? `post-search-result-${activeResult}` : undefined,
        onFocus: () => setSearchFocused(true),
        onBlur: () => setSearchFocused(false),
        onKeyDown: event => {
          if (event.nativeEvent.isComposing) return;
          if (resultsVisible && results.length && ['ArrowDown', 'ArrowUp', 'Enter'].includes(event.key)) {
            event.preventDefault();
            if (event.key === 'Enter') goToResult(activeResult);
            else setActiveResult(index => (index + (event.key === 'ArrowDown' ? 1 : -1) + results.length) % results.length);
          }
        },
      }}
      popup={resultsVisible && <div ref={popup} className="post-search-results">
        <div className="post-search-results-title" role="status">{results.length ? 'Relevant sections' : 'No matching sections. Try another word or topic.'}</div>
        <div id="post-search-results" role="listbox" aria-label="Matching sections">
          {results.map((result, index) => <button key={index} type="button" role="option"
            id={`post-search-result-${index}`} aria-selected={index === activeResult}
            onPointerDown={event => event.preventDefault()}
            onClick={() => goToResult(index)} tabIndex={-1}>
            <strong>{searchMatches(result.title, flexEffects ? searchQuery : undefined)}</strong>
            <span>{searchMatches(result.excerpt, flexEffects ? searchQuery : undefined)}</span>
          </button>)}
        </div>
      </div>}
    >
      {/* Match count */}
      {sesl && searchQuery && matchCount > 0 ? (
        <span className="post-search-find" role="group" aria-label="Matches">
          <span className="post-search-find-count" role="status"><span key={`${matchIndex}-${matchCount}`}>{matchIndex + 1} of {matchCount}</span></span>
          <span className="post-search-find-divider" aria-hidden="true" />
          {([-1, 1] as const).map(direction => (
            <button key={direction} type="button" className="post-search-find-step"
              aria-label={direction < 0 ? 'Previous match' : 'Next match'}
              onMouseDown={event => event.preventDefault()} onClick={() => stepMatch(direction)}>
              <svg data-icon-motion="up" width="24" height="24" viewBox="0 0 24 24" aria-hidden="true" style={{ rotate: direction < 0 ? '0deg' : '180deg' }}>
                <path d="M6.5 14.5 12 9l5.5 5.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
          ))}
        </span>
      ) : searchFocused && searchQuery && matchCount > 0 && (
        <span className="post-search-match-badge" title="Exact phrase matches">{matchCount}</span>
      )}
    </SearchPlate>
  );
}
