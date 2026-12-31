import { isArticleImage } from '../../lib/articleImages';
import { isArticleHeading } from '../../lib/postNavigation';

export const articleTypes = ['Media', 'Graphs', 'Embeds', 'Links', 'Text', 'Quotes'] as const;
export type ArticleType = typeof articleTypes[number];
export type ArticleResult = { title: string; excerpt: string; target: HTMLElement; faviconHost?: string };
export type ArticleIndex = Partial<Record<ArticleType, ArticleResult[]>> & { sections?: HTMLAnchorElement[] };

/** The three-column media grid stops at each edge, including a partial last row. */
export function mediaGridIndex(index: number, key: string, count: number) {
  const columns = 3;
  const column = index % columns;
  switch (key) {
    case 'ArrowLeft': return column > 0 ? index - 1 : index;
    case 'ArrowRight': return column < columns - 1 && index + 1 < count ? index + 1 : index;
    case 'ArrowUp': return index >= columns ? index - columns : index;
    case 'ArrowDown': return index + columns < count ? index + columns : index;
    default: return index;
  }
}

const headings = 'h1,h2,h3,h4,h5,h6';
const embed = 'iframe,.blog-embed-link,[data-iframe-src],.wp-block-embed__wrapper a';
const graph = '.rich-blog--chart';
const selector = [headings, 'img,video,audio', graph, embed, 'a[href],p,blockquote'].join(',');

// The collapsed field only needs a sample of the opening text. Reserve the
// full index (including media, links and jump targets) for active searches.
export function indexArticle(mode: 'preview' | 'full' = 'full'): ArticleIndex {
  const index: ArticleIndex = {};
  const sections = Array.from(document.querySelectorAll<HTMLAnchorElement>('[data-article-sections] a[href]'));
  if (sections.length) return { sections };
  let heading = 'Introduction';
  const blocks = mode === 'preview' ? headings + ',p' : selector;
  for (const target of document.querySelectorAll<HTMLElement>('.body-text :is(' + blocks + ')')) {
    if (target.closest('[hidden]:not(.rich-blog-accordion-panel),[data-heading-link]')) continue;
    if (target.matches(headings)) {
      if (isArticleHeading(target)) heading = target.textContent!.trim();
      continue;
    }
    if (target.parentElement?.closest(graph)) continue;
    let type: ArticleType;
    let text = '';
    let faviconHost: string | undefined;
    if (target.matches('img,video,audio')) {
      if (target instanceof HTMLImageElement && !isArticleImage(target)) continue;
      type = 'Media';
      const alt = target.getAttribute('alt');
      text = target.dataset.caption || target.closest('figure')?.querySelector('figcaption')?.textContent ||
        (alt && alt !== 'Expand image' ? alt : '') || target.title ||
        ({ IMG: 'Image', VIDEO: 'Video', AUDIO: 'Audio' }[target.tagName] + ' ' + ((index.Media?.length ?? 0) + 1));
    } else if (target.matches(embed)) {
      type = 'Embeds';
      const url = target.dataset.iframeSrc || target.dataset.src || target.getAttribute('src') || target.getAttribute('href');
      let host = '';
      try {
        if (url) {
          const resolved = new URL(url, location.href);
          host = resolved.hostname;
          if (/^https?:$/.test(resolved.protocol) && resolved.origin !== location.origin) faviconHost = host;
        }
      } catch { /* Keep the authored title. */ }
      text = [target.title, host].filter(Boolean).join(' · ') || 'Embedded content';
    } else if (target instanceof HTMLAnchorElement) {
      if (!target.textContent?.trim() || target.closest('sup')) continue;
      type = 'Links';
      if (/^https?:$/.test(target.protocol) && target.origin !== location.origin) faviconHost = target.hostname;
      text = [target.textContent.trim(), target.hostname].filter(Boolean).join(' · ');
    } else {
      if (target.matches('p') && target.closest('blockquote,figcaption')) continue;
      type = target.matches(graph) ? 'Graphs' : target.matches('blockquote') ? 'Quotes' : 'Text';
      text = target.textContent?.trim() || '';
      if (!text) continue;
    }
    (index[type] ??= []).push({ title: heading, excerpt: text, target, faviconHost });
    if (mode === 'preview' && index.Text?.length === 12) break;
  }
  return index;
}

// Only suggest phrases present in the current search scope. In particular,
// unfiltered section search doesn't index image alt text or embed URLs.
export function articleSearchHints(index: ArticleIndex, filter: ArticleType | null, limit = 23) {
  const topics = new Map<string, string>();
  const add = (text: string) => {
    const phrase = text.trim().replace(/\s+/g, ' ');
    if (phrase.length < 3 || phrase.length > limit || !/\p{L}/u.test(phrase)) return;
    if (/^(introduction|overview|conclusion|bibliography|references|embedded content|expand image|(?:image|video|audio) \d+)$/i.test(phrase)) return;
    const key = phrase.toLowerCase();
    if (!topics.has(key)) topics.set(key, phrase);
  };
  if (index.sections) {
    for (const link of index.sections) add(link.textContent || '');
  } else {
    const rows = index[filter ?? 'Text'] ?? [];
    const addHeadings = () => {
      for (const { title } of rows) {
        if (topics.size >= 3) break;
        if (title.endsWith('?')) continue;
        add(title.length > limit ? title.split(/ and | [–—] |: /i)[0] : title);
      }
    };
    const addName = (text: string) => {
      // Look for names like “Generative AI” in a short prefix, never whole transcripts.
      const name = text.slice(0, 300).match(/\b[A-Z][\w-]+(?: [A-Z][\w-]+){1,2}\b/)?.[0];
      if (name && !/^(The|This|That|When|Where|How|What|In|On|As|For|And|But|CC) /i.test(name)) add(name);
    };
    if (!filter && rows.length) addName(rows[0].excerpt);
    if (!filter || filter === 'Text') addHeadings();
    for (const { excerpt } of rows) {
      if (topics.size >= 3) break;
      if (filter === 'Links' || filter === 'Embeds') {
        const host = excerpt.split(' · ').at(-1)!.replace(/^www\./, '');
        if (!/^https?:/i.test(host)) add(host.length > limit ? host.split('.').slice(-2).join('.') : host);
      } else {
        if (filter && filter !== 'Text') add(excerpt);
        addName(excerpt);
      }
    }
    if (filter && filter !== 'Text') addHeadings();
  }
  return [...topics.values()].slice(0, 3);
}

export function resultSnippet(text: string, query: string) {
  if (text.length <= 180) return text;
  const term = query.trim().toLocaleLowerCase().split(/\s+/)[0];
  const offset = Math.max(0, text.toLocaleLowerCase().indexOf(term) - 48);
  return (offset ? '…' : '') + text.slice(offset, offset + 177) + (offset + 177 < text.length ? '…' : '');
}
