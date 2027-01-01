'use client';

import { useSearchSuggestions as useSuggestions, type SearchFilter } from '@thatjoshguy/oneui/search';
import { localPreferences } from '../../../lib/browserStorage';
import './SearchPanel.css';

type Suggestion = { key: string; name: string; description: string };

/** Autocomplete from the already filtered list. Focus and the IME stay on the field. */
export function useSearchSuggestions(query: string, results: Suggestion[], complete: (text: string) => void, scope: string, filters: SearchFilter[]) {
  return useSuggestions(query, results, complete, scope, filters, localPreferences);
}
