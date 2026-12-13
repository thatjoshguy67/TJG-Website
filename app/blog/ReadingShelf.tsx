'use client';

import { useEffect, useState } from 'react';
import { track } from '@vercel/analytics';
import { localPreferences } from '../../lib/browserStorage';
import { scrollToPostHeading } from '../../lib/postNavigation';

type Saved = { id: string; title: string; slug: string };
const key = 'blog:saved:v1';
function saved(): Saved[] {
  try {
    const values = JSON.parse(localPreferences.getItem(key) || '[]');
    return Array.isArray(values)
      ? values.filter(
          (v) => v && typeof v.id === 'string' && typeof v.title === 'string' && typeof v.slug === 'string',
        )
      : [];
  } catch {
    return [];
  }
}
function useSaved() {
  const [entries, setEntries] = useState<Saved[]>([]);
  useEffect(() => {
    const sync = () => setEntries(saved());
    sync();
    window.addEventListener('storage', sync);
    window.addEventListener('saved-posts', sync);
    return () => {
      window.removeEventListener('storage', sync);
      window.removeEventListener('saved-posts', sync);
    };
  }, []);
  return entries;
}
function save(entries: Saved[]) {
  localPreferences.setItem(key, JSON.stringify(entries));
  window.dispatchEvent(new Event('saved-posts'));
}
export function ReadingShelf() {
  const entries = useSaved();
  return entries.length ? (
    <details className="post-shelf">
      <summary>Saved articles · {entries.length}</summary>
      <ul>
        {entries.map((entry) => (
          <li key={entry.id}>
            <a href={'/blog/' + encodeURIComponent(entry.slug)}>{entry.title}</a>
            <button
              type="button"
              aria-label={'Remove ' + entry.title}
              onClick={() => save(saved().filter((s) => s.id !== entry.id))}
            >
              Remove
            </button>
          </li>
        ))}
      </ul>
    </details>
  ) : null;
}

export function useReadingTools(post: Saved, enabled: boolean) {
  const entries = useSaved();
  const marked = entries.some((s) => s.id === post.id);
  const [position, setPosition] = useState(0);
  const { slug, id } = post;
  const locationKey = 'blog:position:' + id;
  useEffect(() => {
    if (!enabled) return;
    const content = document.querySelector<HTMLElement>('.post-reading-content .body-text');
    if (!content) return;
    const previous = Number(localPreferences.getItem(locationKey));
    const update = () =>
      setPosition(previous > 0.05 && previous < 0.95 && !window.location.hash ? previous : 0);
    update();
    let timer = 0,
      finished = false;
    const measure = () => {
      clearTimeout(timer);
      timer = 0;
      const { top, bottom, height } = content.getBoundingClientRect();
      if (height < window.innerHeight * 1.5 || top > 0) return;
      const fraction = (100 - top) / height;
      if (bottom <= window.innerHeight + 24) {
        localPreferences.removeItem(locationKey);
        setPosition(0);
        if (!finished) {
          finished = true;
          track('Article end reached', { slug });
        }
      } else if (fraction > 0.05) {
        localPreferences.setItem(locationKey, String(fraction));
        if (fraction >= previous) setPosition(0);
      }
    };
    const schedule = () => {
      if (!timer) timer = window.setTimeout(measure, 350);
    };
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('pagehide', measure);
    return () => {
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('pagehide', measure);
      clearTimeout(timer);
    };
  }, [enabled, slug, locationKey]);
  return {
    marked,
    position,
    toggle: () => {
      const rest = saved().filter((s) => s.id !== id);
      save(marked ? rest : [post, ...rest]);
      if (!marked) track('Article saved', { slug });
    },
    resume: () => {
      const rect = document.querySelector('.post-reading-content .body-text')?.getBoundingClientRect();
      if (rect) scrollToPostHeading(null, window.scrollY + rect.top + position * rect.height - 100);
      setPosition(0);
    },
  };
}
