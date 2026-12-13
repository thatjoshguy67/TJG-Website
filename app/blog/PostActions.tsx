"use client";

import {useReadingTools} from './ReadingShelf';
import { More, Copy, Open } from '@thatjoshguy/oneui-icons';
import { useEffect, useState } from 'react';
import ForceRefreshButton from './[slug]/ForceRefreshButton';
import Menu, { type MenuItem } from '../components/ui/Menu';
import { useReadingPreferences, useFmpCombinedView } from './useReadingPreferences';
import { READING_PREFERENCES, READING_LAYOUT_CHOICES } from './readingPreferenceDefinitions';
import { copyArticleLink } from '../../lib/articleActions';
import { FMP_SLUG } from '../../lib/fmpSections';
import { localPreferences } from '../../lib/browserStorage';
import { useTheme } from '../components/ThemeProvider';
import { usePathname, useRouter } from 'next/navigation';

export default function PostActions({ slug, postId, title, readingEnabled = false, preview = false }: { title?:string; readingEnabled?:boolean; slug: string; postId?: string; preview?: boolean }) {
  const { preferences: savedPreferences, setPreferences: savePreferences, ready } = useReadingPreferences();
  const [previewPreferences, setPreviewPreferences] = useState({ compact: false, focus: false, search: true });
  const preferences = preview ? previewPreferences : savedPreferences;
  const setPreferences = preview ? setPreviewPreferences : savePreferences;
  const { combined, setCombined } = useFmpCombinedView();
  const { fmpSeparatedViewAvailable } = useTheme();
  const pathname = usePathname();
  const router = useRouter();
  const showingCombined = pathname === `/blog/${slug}` && combined;
  const [notice, setNotice] = useState('');
  const [devOptionsEnabled, setDevOptionsEnabled] = useState(false);
  useEffect(() => {
    const sync = () => setDevOptionsEnabled(localPreferences.getItem('developer-options-enabled') === 'true');
    sync();
    window.addEventListener('developer-options-changed', sync);
    window.addEventListener('storage', sync);
    return () => { window.removeEventListener('developer-options-changed', sync); window.removeEventListener('storage', sync); };
  }, []);
  useEffect(() => {
    if (preview) return;
    return () => document.body.classList.remove('post-reading-active', 'post-reading-compact', 'post-reading-focus', 'post-reading-hide-search');
  }, [preview]);
  useEffect(() => {
    if (!ready || preview) return;
    document.body.classList.add('post-reading-active');
    document.body.classList.toggle('post-reading-compact', preferences.compact);
    document.body.classList.toggle('post-reading-focus', preferences.focus);
    document.body.classList.toggle('post-reading-hide-search', !preferences.search);
    window.dispatchEvent(new Event('resize'));
  }, [preferences, ready, preview]);

  const available=Boolean(!preview && readingEnabled && postId && title);
  const reading=useReadingTools({id:postId || slug,title:title || slug,slug},available);
  const items: MenuItem[] = [
    ...READING_LAYOUT_CHOICES.map(({ value, label }, index): MenuItem => ({ id: `layout-${value}`, label, kind: 'radio', checked: preferences.compact === value,
      section: index === 0 ? 'Reading layout' : undefined, keepOpen: true,
      onSelect: () => setPreferences(current => ({ ...current, compact: value })) })),
    ...READING_PREFERENCES.map((item, index): MenuItem => ({ id: item.key, label: item.label, kind: 'checkbox', checked: preferences[item.key], switchIndicator: true, keepOpen: true, section: index === 0 || undefined,
      onSelect: () => setPreferences(current => ({ ...current, [item.key]: !current[item.key] })) })),
  ];
  if (!preview && slug === FMP_SLUG && fmpSeparatedViewAvailable) items.push({ id: 'combined', label: 'Combined view', kind: 'checkbox', checked: showingCombined, switchIndicator: true, keepOpen: true,
    onSelect: () => { setCombined(!showingCombined); if (pathname !== `/blog/${slug}`) router.push(`/blog/${slug}`); } });
  items.push({ id: 'copy', label: 'Copy link', icon: <Copy size={20} color="currentColor" />, section: true, keepOpen: true,
    onSelect: async () => setNotice(await copyArticleLink()) });
  if(available) {
    if(reading.position) items.unshift({id:'resume',label:'Resume at '+Math.round(reading.position*100)+'%',onSelect:reading.resume});
    items.push({id:'bookmark',label:reading.marked?'Remove from saved':'Save article',onSelect:reading.toggle});
  }
  if(!preview) items.push({id:'print',label:'Print article',onSelect:()=>window.print()});
  if (!preview && devOptionsEnabled && postId) {
    const documentId = encodeURIComponent(postId.replace(/^drafts\./, ''));
    items.push(
      { id: 'open-studio', label: 'Open in Sanity Studio', icon: <Open size={20} color="currentColor" />, href: `https://studio.tjg.gg/intent/edit/id=${documentId};type=post`, onSelect: () => {} },
      { id: 'open-admin', label: 'Open in TJG Admin', icon: <Open size={20} color="currentColor" />, href: `https://admin.tjg.gg/content/posts/${documentId}`, onSelect: () => {} },
    );
  }

  return <div className="top-app-bar-action-group" role="group" aria-label="Post actions">
    {!preview && <ForceRefreshButton slug={slug} />}
    <Menu label="Post options" items={items} status={notice} trigger={props => <button {...props} className="top-app-bar-icon" aria-label="More post options" title="More post options"><More color="var(--primary)" /></button>} />
  </div>;
}
