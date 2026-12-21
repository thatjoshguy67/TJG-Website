'use client';

import '../shop/shop.css';
import { useState } from 'react';
import ShortcutPopover from '../components/ShortcutPopover';
import SearchShortcutChip from '../components/SearchShortcutChip';
import { ReadingPreferenceRows } from '../blog/ReadingPreferenceControls';
import PostActions from '../blog/PostActions';
import { Button, Chip } from '../components/ui/Button';
import { ChoiceRow, ItemGroup } from '../components/ui/Rows';
import { READING_LAYOUT_CHOICES } from '../blog/readingPreferenceDefinitions';
import { BlogContentCard, CarouselContentCard, ShopContentCard } from '../components/ContentCards';
import type { BlogSummary } from '../../lib/blog';
import './playground.css';

const examplePost: BlogSummary = {
  id: 'playground-post',
  slug: 'getaway-driver-final-major-project',
  title: { rendered: 'Final Major Project Getaway Driver' },
  excerpt: { rendered: 'Research, planning and production from the final major project.' },
  date: '2026-03-16T00:00:00Z',
  categories: ['final-major-project'],
  tags: [],
  featuredImageUrl: '/images/projects/oneui-bento.png',
};

export function PopoverDemo() {
  return (
    <div className="playground-demo-actions playground-demo-centered">
      <ShortcutPopover title="Search" content={<span>Focus the search field with <SearchShortcutChip />.</span>}>
        {descriptionId => <Button aria-describedby={descriptionId}>Search hint</Button>}
      </ShortcutPopover>
      <ShortcutPopover title="Navigation" placement="right" content={<span>Press <kbd className="keyboard-shortcut-chip">/</kbd> to expand or collapse navigation.</span>}>
        {descriptionId => <Button emphasis="medium" aria-describedby={descriptionId}>Navigation hint</Button>}
      </ShortcutPopover>
    </div>
  );
}

export function MenusDemo() {
  const [preferences, setPreferences] = useState({ compact: false, focus: false, search: true });
  return <div className="playground-demo-stack">
    <PostActions slug={examplePost.slug} preview />
    <ItemGroup aria-label="Reading preferences">
      <ChoiceRow label="Reading layout" description="Text size, paragraph spacing, and image size" options={READING_LAYOUT_CHOICES}
        value={preferences.compact} onChange={compact => setPreferences(current => ({ ...current, compact }))} />
      <ReadingPreferenceRows preferences={preferences} setPreferences={setPreferences} />
    </ItemGroup>
  </div>;
}

export function ContentCardsDemo() {
  const [variant, setVariant] = useState<'shop' | 'blog' | 'carousel'>('shop');
  return (
    <div className="playground-demo-stack">
      <div className="playground-demo-actions" role="group" aria-label="Content card variant">
        {(['shop', 'blog', 'carousel'] as const).map(value => (
          <Chip key={value} aria-pressed={variant === value} onClick={() => setVariant(value)}>
            {value === 'carousel' ? 'Home carousel' : value === 'shop' ? 'Shop' : 'Blog'}
          </Chip>
        ))}
      </div>
      {variant === 'shop' && <ShopContentCard product={{ id: 'playground-product', name: 'One UI Design Kit', url: '/shop', imageUrl: '/images/projects/oneui-design-kit-cover-light.png', formattedPrice: 'Example price' }} />}
      {variant === 'blog' && <BlogContentCard post={examplePost} categories={['Final Major Project']} />}
      {variant === 'carousel' && (
        <div className="playground-card-carousel" aria-label="Home content card carousel" tabIndex={0}>
          <CarouselContentCard post={{ id: examplePost.id, slug: examplePost.slug, title: examplePost.title.rendered, thumbnail: examplePost.featuredImageUrl, date: examplePost.date }} />
          <CarouselContentCard post={{ id: 'playground-fallback', slug: examplePost.slug, title: 'Content card without a thumbnail', thumbnail: null, date: examplePost.date }} />
        </div>
      )}
    </div>
  );
}