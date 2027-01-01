'use client';

import EmptyState from '../components/ui/EmptyState';

export default function BlogError({ reset }: { reset: () => void }) {
  return <div className="main-content">
    <EmptyState panel heading="h1" label="Articles are temporarily unavailable"
      description="We couldn’t load this content. Please try again."
      action={<>
        <button type="button" onClick={reset}>Try again</button>
        <p><a href="/blog">Back to articles</a></p>
      </>} />
  </div>;
}
