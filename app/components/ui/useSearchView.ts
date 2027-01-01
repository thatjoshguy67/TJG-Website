'use client';

import { useSearchView as useSharedView } from '@thatjoshguy/oneui/search';
import { useSesl } from '../ThemeProvider';

export function useSearchView(options: Omit<Parameters<typeof useSharedView>[0], 'sesl' | 'mobile'>) {
  return useSharedView({ ...options, sesl: useSesl() });
}
