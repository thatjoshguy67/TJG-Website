'use client';

import type { ReactNode } from 'react';
import { ItemColumns as Columns } from '@thatjoshguy/oneui';
import { useSesl } from '../ThemeProvider';

/** Each child is a column. Keep a list and its filters together in a fragment. */
export function ItemColumns({ children }: { children: ReactNode }) {
  if (!useSesl()) return children;
  return <Columns className="card-columns-layout" columnClassName="card-column">{children}</Columns>;
}
