'use client';

import { List, ListGrid } from '@thatjoshguy/oneui-icons';
import TopAppBar from '../components/TopAppBar';
import Menu, { type MenuItem } from '../components/ui/Menu';
import { useBlogSearch } from './BlogSearchWrapper';
import './PostActions.css';

function BlogLayoutMenu() {
  const { layout, setLayout } = useBlogSearch();
  const LayoutIcon = layout === 'grid' ? ListGrid : List;
  const items: MenuItem[] = [
    { id: 'grid', label: 'Grid', icon: <ListGrid size={20} color="currentColor" />,
      kind: 'radio', checked: layout === 'grid', onSelect: () => setLayout('grid') },
    { id: 'list', label: 'List', icon: <List size={20} color="currentColor" />,
      kind: 'radio', checked: layout === 'list', onSelect: () => setLayout('list') },
  ];

  return (
    <Menu label="Blog layout" items={items} trigger={props => (
      <button {...props} className="top-app-bar-icon" aria-label="Change blog layout" title="Change blog layout">
        <LayoutIcon color="var(--primary)" />
      </button>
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
