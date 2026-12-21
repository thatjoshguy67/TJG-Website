'use client';

import Link from 'next/link';
import { useState, type ComponentProps } from 'react';

// Keep the first article warm. For later cards, ask Next to prefetch the
// complete route once the visitor shows pointer, touch or keyboard intent.
export default function ArticleLink({ prefetch = true, onPointerEnter, onPointerDown, onFocus, ...props }: ComponentProps<typeof Link>) {
  const [intent, setIntent] = useState(false);
  return <Link {...props} prefetch={intent || prefetch}
    onPointerEnter={event => { setIntent(true); onPointerEnter?.(event); }}
    onPointerDown={event => { setIntent(true); onPointerDown?.(event); }}
    onFocus={event => { setIntent(true); onFocus?.(event); }} />;
}
