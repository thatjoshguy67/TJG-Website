'use client';

import type { AnchorHTMLAttributes, ButtonHTMLAttributes, ReactNode } from 'react';
import Link from 'next/link';
import { OPEN_TRANSITION } from './transitionTypes';
import { useSesl } from '../ThemeProvider';

/** SESL button emphasis: high (filled), medium (neutral contained), low (flat/borderless). */
type Appearance = { emphasis?: 'high' | 'medium' | 'low'; size?: 'normal' | 'compact' };
function classes(sesl: boolean, { emphasis = 'high', size = 'normal', className = '' }: Appearance & { className?: string }) {
  const base = sesl ? `ui-button ui-recoil ui-button--${emphasis} ui-button--${size}` : `blog-button${emphasis === 'high' ? '' : ' blog-button--secondary'}`;
  return className ? `${base} ${className}` : base;
}
export function Button({ emphasis, size, className, ...props }: ButtonHTMLAttributes<HTMLButtonElement> & Appearance) {
  const sesl = useSesl();
  return <button type="button" {...props} className={classes(sesl, { emphasis, size, className })} data-smooth-corners />;
}
export function LinkButton({ emphasis, size, className, ...props }: AnchorHTMLAttributes<HTMLAnchorElement> & Appearance) {
  const sesl = useSesl();
  return <a {...props} className={classes(sesl, { emphasis, size, className })} data-smooth-corners />;
}
/** Selection chip. Legacy styling comes from the caller's class, or the playground chip. */
export function Chip({ className = '', kind = 'choice', ...props }: ButtonHTMLAttributes<HTMLButtonElement> & {
  kind?: 'choice' | 'filter' | 'action';
}) {
  const sesl = useSesl();
  return <button type="button" {...props} data-chip-kind={kind} className={sesl ? `ui-chip ui-recoil ${className}` : className || 'playground-chip'} data-smooth-corners data-smooth-effects />;
}

/** Label and removal are sibling targets. Never nest a button in a button. */
export function EntryChip({ children, label, onRemove, hidden = false }: {
  children: ReactNode; label: string; onRemove?: () => void; hidden?: boolean;
}) {
  return <div className={onRemove ? 'floating-search-filter-chip' : 'floating-search-filter'} data-chip-kind={onRemove ? 'entry' : undefined}>
    {children}
    {onRemove && <button type="button" className="floating-search-filter-chip-close" tabIndex={hidden ? -1 : undefined}
      onClick={onRemove} aria-label={label}>
      <svg data-icon-motion="close" width="8" height="8" viewBox="0 0 10 10" fill="none" aria-hidden="true">
        <path d="M1 1L9 9M9 1L1 9" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      </svg>
    </button>}
  </div>;
}

/** Icon action on artwork. Keep Next's navigation for internal destinations. */
export function IconAction({ label, className, children, href, onPress }: {
  label: string; className: string; children: ReactNode; href?: string; onPress?: () => void;
}) {
  const sesl = useSesl();
  const props = {
    className: sesl ? `ui-recoil ${className}` : className, children,
    'aria-label': label, 'data-hint': sesl || undefined, title: sesl ? undefined : label,
    onClick(event: React.MouseEvent) { event.stopPropagation(); onPress?.(); },
  };
  if (onPress) return <button {...props} type="button" />;
  if (!href) return null;
  return href.startsWith('/') && !href.startsWith('//')
    ? <Link {...props} href={href} transitionTypes={OPEN_TRANSITION} />
    : <a {...props} href={href} target="_blank" rel="noopener noreferrer" />;
}
