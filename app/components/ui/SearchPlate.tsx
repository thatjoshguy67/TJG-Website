'use client';

import type { ComponentProps } from 'react';
import { SearchPlate as Shared } from '@thatjoshguy/oneui/search';
import { useSesl } from '../ThemeProvider';
import './SearchSuggestion.css';
import './SearchPlate.css';

export default function SearchPlate(props: Omit<ComponentProps<typeof Shared>, 'sesl' | 'mobile' | 'unstyled'>) {
  return <Shared {...props} sesl={useSesl()} unstyled />;
}
