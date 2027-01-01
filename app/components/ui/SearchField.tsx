'use client';

import type { ComponentProps } from 'react';
import { SearchInput as Shared } from '@thatjoshguy/oneui/search';
import { useSesl } from '../ThemeProvider';
import './SearchSuggestion.css';

export default function SearchField(props: Omit<ComponentProps<typeof Shared>, 'sesl' | 'mobile' | 'unstyled'>) {
  return <Shared {...props} sesl={useSesl()} />;
}
