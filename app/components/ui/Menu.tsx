'use client';

import type { ComponentProps } from 'react';
import { OverflowMenu } from '@thatjoshguy/oneui/composition';
import { useSesl } from '../ThemeProvider';

export type { MenuItem, MenuTriggerProps } from '@thatjoshguy/oneui/composition';

export default function Menu(props: Omit<ComponentProps<typeof OverflowMenu>, 'sesl'>) {
  return <OverflowMenu {...props} sesl={useSesl()} />;
}
