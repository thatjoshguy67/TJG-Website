'use client';

import { useId } from 'react';
import { SwitchRow } from '../components/ui/Rows';
import { READING_PREFERENCES } from './readingPreferenceDefinitions';
import type { ReadingPreferences } from './useReadingPreferences';

type Props = { preferences: ReadingPreferences; setPreferences: (update: (current: ReadingPreferences) => ReadingPreferences) => void };

/** Switch rows for each reading preference; the caller supplies the group. */
export function ReadingPreferenceRows({ preferences, setPreferences }: Props) {
  const id = useId();
  return READING_PREFERENCES.map(item => <SwitchRow key={item.key} id={`${id}-${item.key}`} label={item.label} description={item.description}
    className={item.desktopOnly ? 'desktop-focus-option' : ''} checked={preferences[item.key]}
    onChange={value => setPreferences(current => ({ ...current, [item.key]: value }))} />);
}
