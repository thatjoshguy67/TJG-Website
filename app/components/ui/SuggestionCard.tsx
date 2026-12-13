'use client';

import type { ReactNode } from 'react';
import { Button } from './Button';

export default function SuggestionCard({ label, icon, action, onDismiss }: {
  label: string; icon: ReactNode; action: ReactNode; onDismiss: () => void;
}) {
  return <aside className="ui-suggestion" aria-label={label} data-smooth-corners>
    <span aria-hidden="true">{icon}</span>
    <strong>{label}</strong>
    {action}
    <Button emphasis="medium" aria-label="Dismiss suggestion" onClick={onDismiss}>
      <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
        <path d="M3 3l10 10M3 13 13 3" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      </svg>
    </Button>
  </aside>;
}
