'use client';

import { GoToTop as BackToTop } from '@thatjoshguy/oneui/composition';
import { useSesl } from '../ThemeProvider';
import { compactScrollTop } from '../useSeslAppBar';

export default function GoToTop() {
  return <BackToTop sesl={useSesl()} getOffset={compactScrollTop} />;
}
