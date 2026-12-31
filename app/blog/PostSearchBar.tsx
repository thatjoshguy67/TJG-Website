'use client';

import { Audio, Video, Document as SectionIcon, Image as MediaIcon, ManageStorage, OpenSplitView, InternetWebsite, Text, Message } from '@thatjoshguy/oneui-icons';
import SearchPanel, { SearchResultContent, useRecentSearches } from '../components/ui/SearchPanel';
import { articleSearchHints, articleTypes, indexArticle, mediaGridIndex, resultSnippet, type ArticleType, type ArticleIndex, type ArticleResult } from './articleSearch';
import SearchPlate from '../components/ui/SearchPlate';
import SiteFavicon from './SiteFavicon';
import { rankPostSections, searchWords } from '../../lib/postSearch';
import { isArticleHeading, postHeadingOffset, scrollToPostHeading } from '../../lib/postNavigation';
import { isKeyboardInput } from '../../lib/keyboard';
import { useReadingPreferences } from './useReadingPreferences';
import { useFlexEffects, useSesl } from '../components/ThemeProvider';
import { searchMatches } from '../components/SearchMatches';

import { memo, useMemo, useState, useEffect, useLayoutEffect, useRef } from 'react';

const icons = { Media: MediaIcon, Graphs: ManageStorage, Embeds: OpenSplitView, Links: InternetWebsite, Text, Quotes: Message };

const MediaPreview = memo(function MediaPreview({ target, label, eager }: { target: HTMLElement; label?: string; eager: boolean }) {
  const image = target instanceof HTMLImageElement ? target : null;
  const video = target instanceof HTMLVideoElement ? target : null;
  // WebKit may fetch a new, smaller candidate even when the article already
  // has a usable copy. Only pin a candidate that actually finished loading.
  const cached = image?.complete && image.naturalWidth ? image.currentSrc : '';
  const src = cached || image?.getAttribute('src') || video?.poster;
  const preview = !cached && image?.dataset.articlePreview;
  const [failed, setFailed] = useState<string>();
  const Icon = video ? Video : image ? MediaIcon : Audio;
  return <>
    {src && src !== failed ? <>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img key={src} alt="" decoding="async" loading={eager ? 'eager' : 'lazy'}
        sizes={label !== undefined ? '(max-width: 699px) 30vw, 220px' : '48px'}
        srcSet={cached ? undefined : image?.srcset || undefined} src={src} onError={() => setFailed(src)} />
      {preview && <span className="search-image-preview" style={{ backgroundImage: `url("data:image/webp;base64,${preview}")` }} />}
    </> : <span className="search-media-fallback"><Icon size={22} color="currentColor" aria-hidden="true" />{label}</span>}
    {video && src && src !== failed && <Video className="search-video-icon" size={20} color="white" aria-hidden="true" />}
  </>;
});

const ArticleResultRow = memo(function ArticleResultRow({ result, filter, query, highlight, eager }: {
  result: ArticleResult; filter: ArticleType | null; query: string; highlight: boolean; eager: boolean;
}) {
  const { title, excerpt, target } = result;
  const Icon = filter ? icons[filter] : SectionIcon;
  let primary = title;
  let detail = resultSnippet(excerpt, query);
  if (filter === 'Graphs' && !query) {
    primary = target.querySelector('.rich-blog-title')?.textContent || excerpt;
    detail = title;
  } else if (filter === 'Links' && target instanceof HTMLAnchorElement) {
    const label = target.textContent?.trim();
    const host = target.hostname.replace(/^www\./, '');
    const path = target.pathname.split('/').filter(Boolean).pop();
    primary = label && !/^https?:\/\//i.test(label) ? label : path || host || title;
    detail = primary === host ? title : host || title;
  } else if (filter === 'Quotes' || filter === 'Text' || filter === 'Embeds') {
    primary = detail;
    detail = title;
  }
  const icon = <Icon size={22} color="currentColor" aria-hidden="true" />;
  return <SearchResultContent
    leading={filter === 'Media' ? <MediaPreview target={target} eager={eager} /> :
      result.faviconHost ? <SiteFavicon host={result.faviconHost} fallback={icon} /> : icon}
    title={searchMatches(primary, highlight ? query : undefined)} detail={searchMatches(detail, highlight ? query : undefined)} />;
});

// Leave cheap, named options in the listbox so native scrolling and keyboard
// jumps work even on long posts. Mount previews and rich rows just ahead of
// the scroll position, keeping them mounted to preserve measured heights.
function ResultOptions({ results, gallery, filter, query, highlight, active, select }: {
  results: ArticleResult[]; gallery: boolean; filter: ArticleType | null; query: string;
  highlight: boolean; active: number; select: (index: number) => void;
}) {
  const list = useRef<HTMLDivElement>(null);
  const [loaded, setLoaded] = useState(() => new Set<number>());
  const bottomOffset = useRef<number | null>(null);
  // A jump to the end can fill in several variable-height rows above the
  // selected option. Keep it clear of the search bar unless the user moved.
  useLayoutEffect(() => {
    const root = list.current?.parentElement;
    if (root && bottomOffset.current === root.scrollTop) root.scrollTop = root.scrollHeight;
    bottomOffset.current = null;
  }, [loaded]);
  // Five rows of thumbnails or about two screens of text.
  const initial = gallery ? 15 : 10;
  const eagerCount = gallery ? 6 : 5;
  const connection = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
  const preload = filter === 'Media' && !connection?.saveData && !connection?.effectiveType?.endsWith('2g');
  const observeFrom = preload ? eagerCount : initial;
  useEffect(() => {
    const root = list.current?.parentElement;
    if (!root || results.length <= observeFrom || !('IntersectionObserver' in window)) return;
    const observer = new IntersectionObserver(entries => {
      const nearby = entries.filter(entry => entry.isIntersecting);
      if (!nearby.length) return;
      const indices = nearby.map(({ target }) => {
        observer.unobserve(target);
        return Number(target.getAttribute('data-result-index'));
      });
      if (!gallery && root.scrollTop > 0 && root.scrollHeight - root.clientHeight - root.scrollTop <= 1) {
        bottomOffset.current = root.scrollTop;
      }
      setLoaded(previous => {
        const next = new Set(previous);
        for (const index of indices) next.add(index);
        return next;
      });
    }, { root, rootMargin: gallery ? '50% 0px' : '360px 0px' });
    root.querySelectorAll('[data-result-index]').forEach(item => observer.observe(item));
    return () => observer.disconnect();
  }, [results, observeFrom, gallery]);

  return <div ref={list} id="post-search-results" role="listbox" aria-label={filter || 'Matching sections'}
    className={gallery ? 'search-media-grid' : undefined}>
    {results.map((result, index) => {
      const ready = index < initial || index === active || loaded.has(index) || !('IntersectionObserver' in window);
      const eager = index < eagerCount || (preload && loaded.has(index));
      const label = gallery ? result.excerpt + ' · ' + result.title : undefined;
      return <button key={index} type="button" role="option" className={gallery ? 'search-media-tile' : 'search-result-row'}
        data-result-index={index >= observeFrom ? index : undefined}
        style={!ready && !gallery ? { height: 82 } : undefined}
        id={`post-search-result-${index}`} aria-selected={index === active}
        aria-label={ready || gallery ? label : resultSnippet(result.excerpt, query) + ' · ' + result.title} title={label}
        onPointerDown={event => event.preventDefault()} onClick={() => select(index)} tabIndex={-1}>
        {ready && (gallery ? <MediaPreview target={result.target} label={label} eager={eager} /> :
          <ArticleResultRow result={result} filter={filter} query={query} highlight={highlight} eager={eager} />)}
      </button>;
    })}
  </div>;
}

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
  const [sections, setSections] = useState<ArticleResult[]>([]);
  const [article, setIndex] = useState<ArticleIndex>({});
  const [filter, setFilter] = useState<ArticleType | null>(null);
  const [searchFocused, setSearchFocused] = useState(false);
  const [hintLimit, setHintLimit] = useState(23);
  const [collapsedHints, setCollapsedHints] = useState<string[]>([]);
  const hints = useMemo(() => {
    if (!searchFocused) return collapsedHints;
    if (filter) return articleSearchHints(article, filter, hintLimit);
    // The full index can rank a late heading above the example already on
    // screen. Preserve the preview order when opening the field to accept it.
    const preview = collapsedHints.filter(hint => hint.length <= hintLimit);
    const full = articleSearchHints(article, null, hintLimit);
    return [...new Set([...preview, ...full])].slice(0, 3);
  }, [searchFocused, article, filter, hintLimit, collapsedHints]);
  const placeholder = filter ? `Search ${filter.toLowerCase()}`
    : sesl ? 'What are you looking for?' : 'Search…';
  const history = useRecentSearches('articles');
  const results = useMemo(() => {
    if (article.sections) return article.sections
      .filter(link => link.textContent?.toLocaleLowerCase().includes(searchQuery.trim().toLocaleLowerCase()))
      .map(target => ({ target, title: target.textContent!.trim(), excerpt: '' }));
    if (!filter) return sections;
    if (!searchQuery.trim()) return article[filter] ?? [];
    const terms = searchQuery.toLocaleLowerCase().trim().split(/\s+/);
    return (article[filter] ?? []).filter(item => {
      const text = (item.title + ' ' + item.excerpt).toLocaleLowerCase();
      return terms.every(term => text.includes(term));
    });
  }, [sections, article, filter, searchQuery]);
  const [activeResult, setActiveResult] = useState(0);
  const [resultsQuery, setResultsQuery] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);
  const dismissRef = useRef<(() => void) | null>(null);
  const cancelJump = useRef<(() => void) | null>(null);
  useEffect(() => () => cancelJump.current?.(), []);

  function scrollToHeading(target: HTMLElement | null, fallback = 0) {
    cancelJump.current?.();
    cancelJump.current = scrollToPostHeading(target, fallback);
  }
  function goToResult(index: number) {
    const result = results[index];
    if (!result) return;
    history.remember(searchQuery);
    dismissRef.current?.();
    if (article.sections) { result.target.click(); return; }
    const slide = result.target.closest<HTMLElement>('[data-slide-index]');
    if (slide) slide.closest('.native-slideshow')?.querySelectorAll<HTMLButtonElement>('.native-slideshow__dot')[Number(slide.dataset.slideIndex)]?.click();
    revealAnswer(result.target);
    requestAnimationFrame(() => scrollToHeading(result.target));
  }
  const popup = useRef<HTMLDivElement>(null);
  const gallery = filter === 'Media' && !searchQuery;
  const resultsVisible = searchFocused && (filter !== null || (!!searchQuery.trim() && (!!article.sections || resultsQuery === searchQuery)));
  const filters = article.sections ? article.sections.map(link => ({
    id: link.href, label: link.textContent!.trim(), icon: SectionIcon, selected: false, select: () => { dismissRef.current?.(); link.click(); },
  })) : articleTypes.filter(type => article[type]?.length).map(type => {
    return { id: type, label: type, icon: icons[type],
      selected: filter === type, select: () => {
        setActiveResult(0);
        setFilter(filter === type ? null : type);
        if (document.activeElement !== document.body) inputRef.current?.focus({ preventScroll: true });
      } };
  });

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
    const style = getComputedStyle(panel);
    const bottom = bounds.bottom - (parseFloat(style.scrollPaddingBottom) || 0);
    const top = bounds.top + Math.min(parseFloat(style.scrollPaddingTop) || 0,
      Math.max(0, bottom - bounds.top - item.height));
    if (item.top < top) panel.scrollTop += item.top - top;
    else if (item.bottom > bottom) panel.scrollTop += item.bottom - bottom;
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

  // Keep just the examples between searches, without retaining DOM targets.
  // The article can swap between a section list and the combined reader.
  useEffect(() => {
    if (!enabledByDefault && !hasSavedPreferences) return;
    let frame = 0;
    const preview = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        setCollapsedHints(articleSearchHints(indexArticle('preview'), null, window.innerWidth < 375 ? 16 : 23));
      });
    };
    preview();
    const observer = new MutationObserver(preview);
    document.querySelectorAll('.post-reading-content').forEach(root => observer.observe(root, { childList: true }));
    return () => { observer.disconnect(); cancelAnimationFrame(frame); };
  }, [enabledByDefault, hasSavedPreferences]);

  useEffect(() => {
    if (!searchFocused) return;
    let timer: ReturnType<typeof setTimeout>;
    const observer = new MutationObserver(records => {
      if (records.every(record => record.target instanceof Element && record.target.closest('.recharts-wrapper,[data-heading-link]'))) return;
      clearTimeout(timer);
      timer = setTimeout(() => { setIndex(indexArticle()); setActiveResult(0); }, 150);
    });
    document.querySelectorAll('.post-reading-content, .body-text').forEach(root =>
      observer.observe(root, { childList: true, subtree: true }));
    return () => { observer.disconnect(); clearTimeout(timer); };
  }, [searchFocused]);

  // CSS ranges leave React-owned text nodes intact, including during rerenders.
  useEffect(() => {
    if (filter || article.sections) return;
    const rebuild = () => {
      CSS.highlights?.delete('post-search');
      const query = searchQuery.trim().toLocaleLowerCase();
      if (!query) { setMatches([]); setMatchIndex(0); setSections([]); setResultsQuery(searchQuery); return; }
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
      setSections(rankPostSections(sections, query).map(({ index }) => {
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
  }, [searchQuery, filter, article.sections]);

  // SESL find: one active occurrence in solid blue; previous/next wrap around.
  useEffect(() => {
    const range = matches[matchIndex];
    if (filter || !sesl || !matchCount || !range || typeof Highlight === 'undefined' || !CSS.highlights) return;
    CSS.highlights.set('post-search-active', new Highlight(range));
    return () => { CSS.highlights?.delete('post-search-active'); };
  }, [filter, sesl, matches, matchCount, matchIndex]);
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
      placeholder={placeholder} suggestions={hints} dismissRef={dismissRef} hasActiveFilter={filter !== null}
      value={searchQuery} onChange={value => { setActiveResult(0); setSearchQuery(value.slice(0, 200)); }}
      onDismiss={() => {
        setCollapsedHints(filter ? articleSearchHints(article, null, hintLimit) : hints);
        setSearchFocused(false);
        setFilter(null);
        setIndex({});
      }}
      inputRef={inputRef}
      inputProps={{
        role: 'combobox',
        'aria-autocomplete': 'list',
        'aria-expanded': resultsVisible && results.length > 0,
        'aria-controls': resultsVisible ? 'post-search-results' : undefined,
        'aria-activedescendant': resultsVisible && results.length ? `post-search-result-${activeResult}` : undefined,
        autoComplete: 'off',
        onFocus: () => {
          if (searchFocused) return;
          setHintLimit(window.innerWidth < 375 ? 16 : 23);
          setIndex(indexArticle());
          history.load();
          setSearchFocused(true);
        },
        onKeyDown: event => {
          if (event.nativeEvent.isComposing || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
          const sideways = gallery && (event.key === 'ArrowLeft' || event.key === 'ArrowRight');
          if (resultsVisible && results.length && (sideways || ['ArrowDown', 'ArrowUp', 'Enter'].includes(event.key))) {
            event.preventDefault();
            if (event.key === 'Enter') goToResult(activeResult);
            else if (gallery) setActiveResult(index => mediaGridIndex(index, event.key, results.length));
            else setActiveResult(index => (index + (event.key === 'ArrowDown' ? 1 : -1) + results.length) % results.length);
          }
        },
      }}
      popup={searchFocused && <SearchPanel heading={article.sections ? 'Sections' : 'Filters'} shortcuts={!article.sections}
        filters={article.sections && searchQuery ? [] : filters} history={!filter && !searchQuery ? history : undefined}
        recall={term => { setSearchQuery(term); setActiveResult(0); inputRef.current?.focus({ preventScroll: true }); }}>
        {resultsVisible && <div ref={popup} className="post-search-results" data-no-smooth-corners="">
          <div className="post-search-results-title" role="status">
            {results.length ? <>{filter || 'Relevant sections'} <small>{results.length}</small></> : 'No matches. Try another word or filter.'}
          </div>
          <ResultOptions key={gallery ? 'gallery' : filter} results={results} gallery={gallery} filter={filter}
            query={searchQuery} highlight={flexEffects} active={activeResult} select={goToResult} />
        </div>}
      </SearchPanel>}
    >
      {/* Match count */}
      {!filter && sesl && searchQuery && matchCount > 0 ? (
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
      ) : !filter && searchFocused && searchQuery && matchCount > 0 && (
        <span className="post-search-match-badge" title="Exact phrase matches">{matchCount}</span>
      )}
    </SearchPlate>
  );
}
