'use client';

import { localPreferences } from '../../../lib/browserStorage';
import { useState, type ReactNode } from 'react';
import { Button } from './Button';

export default function SuggestionCard({ label, icon, action, onDismiss, dismissKey }: {
  label: string; icon: ReactNode; action: ReactNode; onDismiss?: () => void; dismissKey?: string;
}) {
  const [dismissed, setDismissed] = useState(false);
  if (dismissed || (dismissKey && localPreferences.getItem(dismissKey))) return null;
  function dismiss() {
    if (dismissKey) localPreferences.setItem(dismissKey, '1');
    setDismissed(true);
    onDismiss?.();
  }
  return <aside className="ui-suggestion" aria-label={label} data-smooth-corners>
    <span aria-hidden="true">{icon}</span>
    <strong>{label}</strong>
    {action}
    <Button emphasis="medium" aria-label="Dismiss suggestion" onClick={dismiss}>
      <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
        <path d="M3 3l10 10M3 13 13 3" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      </svg>
    </Button>
  </aside>;
}
