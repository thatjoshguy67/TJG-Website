'use client';

import type { ReactNode } from 'react';
import { useSesl } from '../ThemeProvider';

/** Gallery NoItemView: centred label and description on the page, no panel. */
export default function EmptyState({ compact, label, description, action, heading: Heading = 'h2', id }: {
  compact?: boolean;
  heading?: 'h1' | 'h2';
  id?: string;
  label: ReactNode;
  description?: ReactNode;
  action?: ReactNode;
}) {
  const sesl = useSesl();
  if (!sesl) return <div className="section">
    <div className="section-header"><Heading id={id} className="title">{label}</Heading></div>
    <div className="panel settings"><div className="body-text">{description && <p>{description}</p>}{action}</div></div>
  </div>;
  return <div className="ui-empty-state" data-compact={compact || undefined} role={Heading === 'h1' ? undefined : 'status'}>
    <Heading id={id} className="ui-empty-state-label">{label}</Heading>
    {description && <p className="ui-empty-state-description">{description}</p>}
    {action && <div className="ui-empty-state-action">{action}</div>}
  </div>;
}
