import type { ReadingPreferences } from './useReadingPreferences';

export type ReadingPreferenceKey = keyof ReadingPreferences;
export const READING_PREFERENCES = [
  { key: 'focus', label: 'Focus mode', description: 'Fade navigation until hovered or focused, and hide the search bar while reading', desktopOnly: true },
  { key: 'search', label: 'Show search bar', description: 'Show search on supported posts; hidden while focus mode is on', desktopOnly: false },
] as const satisfies ReadonlyArray<{ key: ReadingPreferenceKey; label: string; description: string; desktopOnly: boolean }>;

export function effectiveReadingPreferences(preferences: ReadingPreferences) {
  return { ...preferences, search: preferences.search && !preferences.focus };
}

export const READING_LAYOUT_CHOICES = [
  { value: false, label: 'Comfortable' },
  { value: true, label: 'Compact' },
] as const;
