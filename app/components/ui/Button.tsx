'use client';

import type { AnchorHTMLAttributes, ButtonHTMLAttributes, ReactNode } from 'react';
import Link from 'next/link';
import { Button as KitButton, LinkButton as KitLinkButton } from '@thatjoshguy/oneui';
import { IconButton } from './IconButton';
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
  if (sesl) return <KitButton {...props} emphasis={emphasis} size={size}
    className={classes(true, { emphasis, size, className })} data-smooth-corners />;
  return <button type="button" {...props} className={classes(sesl, { emphasis, size, className })} data-smooth-corners />;
}
export function LinkButton({ emphasis, size, className, ...props }: AnchorHTMLAttributes<HTMLAnchorElement> & Appearance) {
  const sesl = useSesl();
  if (sesl && props.href != null) return <KitLinkButton {...props} href={props.href} emphasis={emphasis} size={size}
    className={classes(true, { emphasis, size, className })} data-smooth-corners />;
  return <a {...props} className={classes(sesl, { emphasis, size, className })} data-smooth-corners />;
}
/** Selection chip. Legacy styling comes from the caller's class, or the playground chip. */
export function Chip({ className = '', kind = 'choice', ...props }: ButtonHTMLAttributes<HTMLButtonElement> & {
  kind?: 'choice' | 'filter' | 'action';
}) {
  const sesl = useSesl();
  return <button type="button" {...props} data-chip-kind={kind} className={sesl ? `ui-chip ui-recoil ${className}` : className || 'playground-chip'} data-smooth-corners data-smooth-effects />;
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
  if (onPress) return <IconButton {...props} />;
  if (!href) return null;
  return href.startsWith('/') && !href.startsWith('//')
    ? <Link {...props} href={href} transitionTypes={OPEN_TRANSITION} />
    : <a {...props} href={href} target="_blank" rel="noopener noreferrer" />;
}
