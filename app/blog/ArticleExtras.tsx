'use client';

import dynamic from 'next/dynamic';

// Keep these boundaries on the client so the bundler splits individual
// features. Next still renders the selected blocks on the server.
export const SiteRichBlogBlock = dynamic(() => import('./SiteRichBlogBlock'));
export const Hint = dynamic(() => import('./ArticleHint'));
