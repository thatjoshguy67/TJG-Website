'use client';

import { ViewTransition, type ReactNode } from 'react';
import { useSesl } from '../ThemeProvider';

export { OPEN_TRANSITION, CLOSE_TRANSITION } from './transitionTypes';

const enter = { 'sesl-open': 'sesl-open-enter', 'sesl-close': 'sesl-close-enter', default: 'none' };
const exit = { 'sesl-open': 'sesl-open-exit', 'sesl-close': 'sesl-close-exit', default: 'none' };

/** SESL fragment open/close motion for a page in the settings-style hierarchy. */
export default function PageTransition({ children }: { children: ReactNode }) {
  const sesl = useSesl();
  if (!sesl) return children;
  return <ViewTransition enter={enter} exit={exit} default="none">{children}</ViewTransition>;
}
