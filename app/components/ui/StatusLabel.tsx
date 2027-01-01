import type { ReactNode } from 'react';

/** A text status, separate from the count and dot indicators on rows. */
export function StatusLabel({ children, className }: { children: ReactNode; className?: string }) {
  return <span className={className ? 'beta-chip ' + className : 'beta-chip'}>{children}</span>;
}
