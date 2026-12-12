'use client';

import { useState } from 'react';
import { List, ListFilter, ListGrid, More } from '@thatjoshguy/oneui-icons';
import type { BlogCategory } from '../../lib/blog';
import { blogSortLabels, type BlogSort } from '../../lib/blogSort';
import TopAppBar from '../components/TopAppBar';
import ConfirmDialog from '../components/ui/ConfirmDialog';
import Menu, { type MenuItem } from '../components/ui/Menu';
import { RadioRow } from '../components/ui/Rows';
import { useBlogSearch } from './BlogSearchWrapper';
import './PostActions.css';

function BlogFilterDialog({ categories, onClose }: { categories: BlogCategory[]; onClose: () => void }) {
  const { activeCategory, sort, applyFilters } = useBlogSearch();
  const [category, setCategory] = useState(activeCategory);
  const [order, setOrder] = useState(sort);

  return (
    <ConfirmDialog title="Filter and sort" onCancel={onClose} onConfirm={() => {
      applyFilters(category, order);
      onClose();
    }}>
      <fieldset className="blog-filter-options">
        <legend>Sort by</legend>
        {(Object.keys(blogSortLabels) as BlogSort[]).map(key => (
          <RadioRow key={key} name="blog-sort" value={key} label={blogSortLabels[key]}
            checked={order === key} onChange={() => setOrder(key)} />
        ))}
      </fieldset>
      {categories.length > 0 && (
        <fieldset className="blog-filter-options">
          <legend>Category</legend>
          <RadioRow name="blog-category" value="" label="All categories"
            checked={category === null} onChange={() => setCategory(null)} />
          {categories.map(({ slug, name }) => (
            <RadioRow key={slug} name="blog-category" value={slug} label={name}
              checked={category === slug} onChange={() => setCategory(slug)} />
          ))}
        </fieldset>
      )}
    </ConfirmDialog>
  );
}

function BlogOptions({ categories }: { categories: BlogCategory[] }) {
  const { layout, setLayout } = useBlogSearch();
  const [editing, setEditing] = useState(false);
  const items: MenuItem[] = [
    { id: 'filters', label: 'Filter and sort', icon: <ListFilter size={20} color="currentColor" />, onSelect: () => setEditing(true) },
    { id: 'grid', section: 'Layout', label: 'Grid', icon: <ListGrid size={20} color="currentColor" />,
      kind: 'radio', checked: layout === 'grid', onSelect: () => setLayout('grid') },
    { id: 'list', label: 'List', icon: <List size={20} color="currentColor" />,
      kind: 'radio', checked: layout === 'list', onSelect: () => setLayout('list') },
  ];

  return (
    <>
      <Menu label="Blog options" items={items} trigger={props => (
        <button {...props} className="top-app-bar-icon" aria-label="More blog options" title="More blog options">
          <More color="var(--primary)" />
        </button>
      )} />
      {editing && <BlogFilterDialog categories={categories} onClose={() => setEditing(false)} />}
    </>
  );
}

export default function BlogDynamicHeader({ categories }: { categories?: BlogCategory[] }) {
  return (
    <TopAppBar
      title="Blog"
      hideBarTitleOnMobile
      actions={categories && <BlogOptions categories={categories} />}
      mobileSettingsHref="/settings?from=%2Fblog"
    />
  );
}
