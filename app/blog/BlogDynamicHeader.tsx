'use client';

import { IconButton } from '../components/ui/IconButton';
import { List, ListGrid } from '@thatjoshguy/oneui-icons';
import TopAppBar from '../components/TopAppBar';
import Menu, { type MenuItem } from '../components/ui/Menu';
import { useBlogSearch } from './BlogSearchWrapper';
import './PostActions.css';

function BlogLayoutMenu() {
  const { layout, setLayout } = useBlogSearch();
  const LayoutIcon = layout === 'grid' ? ListGrid : List;
  const items: MenuItem[] = [
    { id: 'grid', label: 'Grid', icon: <ListGrid data-icon-motion="grid" size={20} color="currentColor" />,
      kind: 'radio', checked: layout === 'grid', onSelect: () => setLayout('grid') },
    { id: 'list', label: 'List', icon: <List data-icon-motion="list" size={20} color="currentColor" />,
      kind: 'radio', checked: layout === 'list', onSelect: () => setLayout('list') },
  ];

  return (
    <Menu label="Blog layout" items={items} trigger={props => (
      <IconButton {...props} aria-label="Change blog layout" title="Change blog layout">
        <LayoutIcon data-icon-motion={layout} color="var(--primary)" />
      </IconButton>
    )} />
  );
}

export default function BlogDynamicHeader({ showLayout = false }: { showLayout?: boolean }) {
  return (
    <TopAppBar
      title="Blog"
      hideBarTitleOnMobile
      actions={showLayout && <BlogLayoutMenu />}
      mobileSettingsHref="/settings?from=%2Fblog"
    />
  );
}
