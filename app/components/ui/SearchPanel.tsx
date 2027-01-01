'use client';

import { useRecentSearches as useSharedHistory } from '@thatjoshguy/oneui/search';
import { localPreferences } from '../../../lib/browserStorage';
import './SearchPanel.css';

export { SearchPanel as default, SearchResultContent, type SearchFilter } from '@thatjoshguy/oneui/search';

export function useRecentSearches(scope: string) {
  return useSharedHistory(scope, localPreferences);
}
