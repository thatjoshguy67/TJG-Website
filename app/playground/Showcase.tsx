'use client';

import '../styles/settings.css';
import '../blog/FloatingSearchBar.css';
import './playground.css';
import { useEffect, useRef, useState } from 'react';
import { useParams, useSearchParams } from 'next/navigation';
import { useTheme } from '../components/ThemeProvider';
import TopAppBar from '../components/TopAppBar';
import PageTransition from '../components/ui/PageTransition';
import GoToTop from '../components/ui/GoToTop';
import { useSearchSuggestions } from '../components/ui/useSearchSuggestions';
import SearchPlate from '../components/ui/SearchPlate';
import Link from 'next/link';
import { IconButton } from '../components/ui/IconButton';
import Menu from '../components/ui/Menu';
import { useThemeMenuItems } from '../components/ui/useThemeMenuItems';
import { ArrowRight, More, Equalizer, BulletList, Message, Navigationbar, Puzzle, Grid, Website, FontSize, Labs } from '@thatjoshguy/oneui-icons';
import { Button, LinkButton } from '../components/ui/Button';
import { Caption, CategoryHeader, InformationRow, ItemGroup, ItemSection, NavigationRow } from '../components/ui/Rows';
import { ExpandableGroup } from '../components/ui/Controls';
import EmptyState from '../components/ui/EmptyState';
import { catalogue, destinations, examples, type Example, type ExampleId } from './catalogue';
import Sample, { InGallery } from './Sample';

// A row may compare two related examples. Filtering must never pair unrelated neighbours.
const rows: (ExampleId | [ExampleId, ExampleId])[] = [
  'typography', 'button',
  'section', ['switch', 'checkbox-row'], 'radio-group',
  'chip-group', ['edit-text', 'search-field'], ['dropdown', 'menu'], 'slider', ['spinner', 'progress'],
  'tabs', 'app-bar',
  'dialog', 'toast', 'tooltip', 'badge', 'empty', 'suggestions',
  ['filmstrip', 'slideshow'], 'colours', 'geometry', 'motion', 'animated-text',
  ['activity-cards', 'profile'],
];
// The gallery combines these examples. Keep each detail route and its search terms.
const galleryParents: Partial<Record<ExampleId, ExampleId>> = {
  'switch-screen-row': 'section', override: 'section', expandable: 'section',
  'expandable-action-row': 'section', 'icon-tabs': 'tabs',
};

function galleryTarget(slug: ExampleId, items: Example[]) {
  const parent = galleryParents[slug];
  return parent && items.some(item => item.slug === parent) ? parent : slug;
}
const placed = new Set(rows.flat());
const layout = [...rows, ...examples.filter(item => !placed.has(item.slug)).map(item => item.slug)];
const media: ExampleId[] = ['expandable-action-row', 'filmstrip'];

// Keep old detail URLs usable, but only send people away from the gallery
// for tools and larger simulations that need their own space.
function hasDetail(item: Example) {
  return item.slug === 'colours' || item.slug === 'type-lab' || (item.group === 'Site examples' && item.slug !== 'now-bar');
}

// Only remember an index selection for the trip back from its detail view.
let returnTarget: { href: string; index: string; scroll: number } | undefined;

function DesignTokens({ names }: { names: string[] }) {
  const list = useRef<HTMLDivElement>(null);
  const [values, setValues] = useState<string[]>([]);
  useEffect(() => {
    const element = list.current;
    if (!element) return;
    const update = () => {
      const style = getComputedStyle(element);
      setValues(names.map(name => style.getPropertyValue(name).trim()));
    };
    update();
    const observer = new MutationObserver(update);
    observer.observe(document.documentElement, { attributes: true });
    return () => observer.disconnect();
  }, [names]);
  return <>
    <CategoryHeader id="design-tokens">Design tokens</CategoryHeader>
    <ItemGroup ref={list} aria-labelledby="design-tokens">
      {names.map((name, index) => <InformationRow key={name}
        label={<code className="showcase-token">{name}</code>} description={values[index]} />)}
    </ItemGroup>
  </>;
}

function Preview({ slug }: { slug: ExampleId }) {
  return media.includes(slug)
    ? <div className="playground-media"><Sample id={slug} /></div>
    : <Sample id={slug} />;
}

function CodeExample({ item }: { item: Example }) {
  const [message, setMessage] = useState('');
  async function copy() {
    try {
      await navigator.clipboard.writeText(item.code);
      setMessage('Copied');
    } catch {
      setMessage('Select the example to copy it manually.');
    }
  }
  return <ExpandableGroup label="View code" description={item.native ? 'Samsung reference · ' + item.native : undefined}>
    <div className="showcase-code">
      {item.guidance && <p className="ui-caption">{item.guidance}</p>}
      <pre><code>{item.code}</code></pre>
      <Button size="compact" emphasis="low" onClick={copy}>Copy code</Button>
      <span className="ui-caption" role="status">{message}</span>
    </div>
  </ExpandableGroup>;
}

function ExampleNotes({ item, available, suffix }: { item: Example; available: Example[]; suffix: string }) {
  const related = item.related?.flatMap(slug => available.filter(entry => entry.slug === slug && entry.slug !== 'selection'));
  return <>
    <CodeExample item={item} />
    {item.tokens && <DesignTokens names={item.tokens} />}
    {item.hosts.length > 0 ? <ItemSection title="Used on">
      {item.hosts.map(host => <NavigationRow key={host} label={host} href={destinations[host]} prefetch={false} />)}
    </ItemSection> : <Caption>Experimental · Available for evaluation in the showcase only.</Caption>}
    {!!related?.length && <ItemSection title="Related examples">
      {related.map(entry => {
        const target = galleryTarget(entry.slug, available);
        const href = hasDetail(entry) ? '/playground/' + entry.slug + suffix : '/playground#example-' + target;
        return <NavigationRow key={entry.slug} label={entry.title} href={href} prefetch={false} />;
      })}
    </ItemSection>}
  </>;
}

function Detail({ item, available, suffix }: { item: Example; available: Example[]; suffix: string }) {
  const [version, reset] = useState(0);
  return <article className="oneui-columns card-columns-layout showcase-detail" aria-label={item.title}>
    <div className="oneui-column card-column">
      <Caption>{item.summary}</Caption>
      <Preview key={version} slug={item.slug} />
      <div className="showcase-actions">
        <Button size="compact" emphasis="low" onClick={() => reset(v => v + 1)}>Reset example</Button>
      </div>
    </div>
    <div className="oneui-column card-column">
      <ExampleNotes item={item} available={available} suffix={suffix} />
    </div>
  </article>;
}

/** Large site simulations and tools have their own pages unless explicitly requested. */
function Gallery({ items, suffix, all, homeDemo }: {
  items: Example[]; suffix: string; all: boolean; homeDemo: boolean;
}) {
  const bySlug = new Map(items.map(item => [item.slug, item]));
  const typeLabAction = useTheme().seslRedesign && !all && bySlug.has('type-lab') && bySlug.has('typography');
  if (typeLabAction) bySlug.delete('type-lab');
  const visible = layout.flatMap(row => {
    const entries = (Array.isArray(row) ? row : [row]).flatMap(slug => bySlug.get(slug) ?? []);
    return entries.map(item => ({ item, paired: entries.length === 2 }));
  });
  return <InGallery.Provider value={true}>
    {visible.map(({ item, paired }) => {
      const separate = !all && hasDetail(item);
      return <section key={item.slug} className="oneui-column card-column showcase-example playground-section" data-paired={paired || undefined} aria-labelledby={'example-' + item.slug}>
        <CategoryHeader id={'example-' + item.slug}
          summary={<>{item.group === 'Experimental' && 'Experimental · '}{item.summary}</>}
          action={item.slug === 'now-bar' && homeDemo
            ? <LinkButton href="/?nowbar=all" size="compact" emphasis="medium">Open in Home</LinkButton>
            : item.slug === 'typography' && typeLabAction &&
              <LinkButton href={'/playground/type-lab' + suffix} size="compact" emphasis="medium">Type Lab</LinkButton>}>
          {separate ? <Link href={'/playground/' + item.slug + suffix} prefetch={false}
            onClick={event => {
              if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
              returnTarget = { href: event.currentTarget.href, index: location.href, scroll: window.scrollY };
            }}>
            {item.title}<ArrowRight size={13} color="currentColor" aria-hidden="true" />
          </Link> : item.title}
        </CategoryHeader>
        {!separate && <div className="showcase-sample"><Preview slug={item.slug} /></div>}
      </section>;
    })}
  </InGallery.Provider>;
}

const groupIcons: Record<string, typeof Grid> = {
  Controls: Equalizer, Lists: BulletList, Feedback: Message, Navigation: Navigationbar, Patterns: Puzzle,
  Foundations: Grid, 'Site examples': Website, 'Type Lab': FontSize, Experimental: Labs,
};

export default function Showcase({ nowBar }: { nowBar: 'inline' | 'home' | false }) {
  const { seslRedesign: sesl, flexFont } = useTheme();
  const themeItems = useThemeMenuItems();
  const params = useSearchParams();
  const { example } = useParams<{ example?: string }>();
  const [query, setQuery] = useState(params.get('q') || '');
  const [group, setGroup] = useState(Object.keys(catalogue).find(value => value === params.get('group')) || 'All');
  const from = params.get('from');
  const parent = from && /^\/(?![\\/])/.test(from) ? from : '/settings';
  const available = examples.filter(item => !item.requires || { sesl, flex: flexFont, nowBar }[item.requires]);
  const current = available.find(item => item.slug === example);
  const all = example === 'all';
  const search = query.trim().toLowerCase();
  const matches = (item: Example) => {
    const text = [item.title, item.slug, item.native, item.group, item.aliases, item.summary, ...item.hosts].join(' ').toLowerCase();
    return search.split(/\s+/).every(word => text.includes(word));
  };
  const candidates = available.filter(item => group === 'All' || item.group === group);
  const matchingSlugs = new Set(candidates.filter(matches).map(item => galleryTarget(item.slug, candidates)));
  const results = candidates.filter(item => item.slug !== 'selection' && matchingSlugs.has(item.slug));

  function parameters(q: string, category: string) {
    const values = new URLSearchParams();
    if (q) values.set('q', q);
    if (category !== 'All') values.set('group', category);
    if (parent !== '/settings') values.set('from', parent);
    return values.size ? '?' + values : '';
  }
  const suffix = parameters(query, group);
  function filter(q: string, category: string) {
    setQuery(q);
    setGroup(category);
    // Keep browser Back useful without adding a history entry per character.
    window.history.replaceState(null, '', location.pathname + parameters(q, category));
  }

  useEffect(() => {
    if (example) return;
    const target = returnTarget;
    returnTarget = undefined;
    if (target?.index === location.href) {
      const link = Array.from(document.querySelectorAll<HTMLAnchorElement>('.showcase-example h2 a'))
        .find(anchor => anchor.href === target.href);
      if (link) {
        link.focus({ preventScroll: true });
        window.scrollTo({ top: target.scroll, behavior: 'instant' });
      }
    }
    function followAnchor() {
      if (location.hash === '#activity-cards') location.replace('/playground/activity-cards' + location.search);
    }
    followAnchor();
    window.addEventListener('hashchange', followAnchor);
    return () => window.removeEventListener('hashchange', followAnchor);
  }, [example]);

  const suggestions = useSearchSuggestions(query, results.map(item => ({
    key: item.slug, name: item.title, description: item.group,
  })), value => filter(value, group), 'examples', [...new Set(available.map(item => item.group))].map(name => ({
    id: name, label: name, icon: groupIcons[name], selected: name === group, select: () => filter(query, name === group ? 'All' : name),
  })));
  const gallery = !example || all;
  const title = all ? 'All examples' : current?.title || 'SESL';
  return <PageTransition><div className="page settings-page">
    <div className="page-body">
      <div className="main-content">
        <TopAppBar title={title} backHref={example ? '/playground' + suffix : parent}
          actions={<Menu label="Theme" items={themeItems} trigger={props =>
            <IconButton {...props} aria-label="Theme options" data-hint>
              <More data-icon-motion="more" size={24} color="currentColor" aria-hidden="true" />
            </IconButton>} />} />
        {!sesl && <p className="ui-caption">Legacy appearance</p>}
        {gallery ? <div className="oneui-columns card-columns-layout showcase-stream playground-columns">
          <Gallery items={results} suffix={suffix} all={all} homeDemo={nowBar === 'home'} />
          {!results.length && <EmptyState compact label="No matching examples"
            action={<Button emphasis="low" onClick={() => filter('', 'All')}>Clear filters</Button>} />}
          {!all && !search && group === 'All' &&
            <Link href={'/playground/all' + suffix} prefetch={false} className="showcase-link">Show all demos inline</Link>}
        </div> : current ? <Detail key={current.slug} item={current} available={available} suffix={suffix} />
          : <EmptyState label="Example unavailable" description="This example requires a feature that is currently switched off." />}
      </div>
      <GoToTop />
      {gallery && <SearchPlate layout="screen" {...suggestions} label="Search examples" placeholder="Search components and patterns"
        value={query} onChange={value => filter(value, group)} />}
    </div>
  </div></PageTransition>;
}
