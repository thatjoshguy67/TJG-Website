'use client';

import type { ReactNode } from 'react';
import { useSesl } from '../ThemeProvider';

/** Gallery NoItemView: centred label and description on the page, no panel. */
export default function EmptyState({ label, description, action }: { label: ReactNode; description?: ReactNode; action?: ReactNode }) {
  const sesl = useSesl();
  if (!sesl) return <div className="section">
    <div className="section-header"><h2 className="title">{label}</h2></div>
    <div className="panel settings"><div className="body-text">{description && <p>{description}</p>}{action}</div></div>
  </div>;
  return <div className="ui-empty-state" role="status">
    <h2 className="ui-empty-state-label">{label}</h2>
    {description && <p className="ui-empty-state-description">{description}</p>}
    {action && <div className="ui-empty-state-action">{action}</div>}
  </div>;
}
