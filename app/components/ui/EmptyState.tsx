'use client';

import { EmptyState as KitEmptyState } from '@thatjoshguy/oneui';
import type { ReactNode } from 'react';
import { useSesl } from '../ThemeProvider';

/** Gallery NoItemView: centred label and description on the page, no panel. */
export default function EmptyState({ compact, label, description, action, heading: Heading = 'h2', id, panel }: {
  compact?: boolean;
  panel?: boolean;
  heading?: 'h1' | 'h2';
  id?: string;
  label: ReactNode;
  description?: ReactNode;
  action?: ReactNode;
}) {
  const sesl = useSesl();
  // The article error boundary keeps its existing inset panel in both themes.
  if (panel) return <>
    <Heading id={id}>{label}</Heading>
    <div className="panel settings">{description && <p>{description}</p>}{action}</div>
  </>;
  if (!sesl) return <div className="section">
    <div className="section-header"><Heading id={id} className="title">{label}</Heading></div>
    <div className="panel settings"><div className="body-text">{description && <p>{description}</p>}{action}</div></div>
  </div>;
  return <KitEmptyState className="ui-empty-state" compact={compact} heading={Heading}
    headingId={id} label={label} description={description} action={action} />;
}
