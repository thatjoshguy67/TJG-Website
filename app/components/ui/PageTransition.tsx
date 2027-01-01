'use client';

import type { ReactNode } from 'react';
import { PageTransition as Transition } from '@thatjoshguy/oneui/motion';
import { useSesl } from '../ThemeProvider';

export { OPEN_TRANSITION, CLOSE_TRANSITION } from './transitionTypes';

export default function PageTransition({ children }: { children: ReactNode }) {
  return useSesl() ? <Transition>{children}</Transition> : children;
}
