'use client';

import type { ReactNode } from 'react';

// This boundary streams after the global corner observer can start. Its
// attribute observer picks up the group and thumbnails once React commits.
function enableSmoothing(node: HTMLElement | null) {
  node?.removeAttribute('data-no-smooth-corners');
}

export default function ReadingLinksNav({ children }: { children: ReactNode }) {
  return (
    <nav className="post-reading-links" aria-label="More articles" data-no-smooth-corners ref={enableSmoothing}>
      {children}
    </nav>
  );
}
