'use client';

import { localPreferences } from '../../../lib/browserStorage';
import { useRef, useState, type ReactNode } from 'react';
import { canAnimateList } from './ListMotion';
import { Button } from './Button';

export default function SuggestionCard({ label, icon, action, onDismiss, dismissKey }: {
  label: string; icon: ReactNode; action: ReactNode; onDismiss?: () => void; dismissKey?: string;
}) {
  const ref = useRef<HTMLElement>(null);
  const [dismissed, setDismissed] = useState(false);
  if (dismissed || (dismissKey && localPreferences.getItem(dismissKey))) return null;
  function dismiss() {
    const card = ref.current;
    if (card && canAnimateList() && card.animate) {
      if (card.inert) return;
      card.inert = true;
      const style = getComputedStyle(card);
      const motion = card.animate([
        { height: style.height, marginBlock: style.marginBlock, paddingBlock: style.paddingBlock, opacity: style.opacity },
        { height: '0px', marginBlock: '0px', paddingBlock: '0px', opacity: 0 },
      ], { duration: 350, easing: 'cubic-bezier(.4,.6,0,1)', fill: 'forwards' });
      motion.onfinish = finish;
      motion.oncancel = finish;
    } else finish();
  }
  function finish() {
    if (dismissKey) localPreferences.setItem(dismissKey, '1');
    setDismissed(true);
    onDismiss?.();
  }
  return <aside ref={ref} className="ui-suggestion" aria-label={label} data-smooth-corners>
    <span aria-hidden="true">{icon}</span>
    <strong>{label}</strong>
    {action}
    <Button emphasis="medium" aria-label="Dismiss suggestion" onClick={dismiss}>
      <svg data-icon-motion="close" width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
        <path d="M3 3l10 10M3 13 13 3" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      </svg>
    </Button>
  </aside>;
}
