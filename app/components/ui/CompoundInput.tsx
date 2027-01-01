'use client';

import type { ComponentProps } from 'react';
import { CompoundInput as Shared } from '@thatjoshguy/oneui/composition';
import { useSesl } from '../ThemeProvider';

export function CompoundInput(props: Omit<ComponentProps<typeof Shared>, 'sesl' | 'mobile' | 'unstyled'>) {
  return <Shared {...props} sesl={useSesl()} />;
}
