'use client';

import type { AnchorHTMLAttributes, ButtonHTMLAttributes } from 'react';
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
export function Chip({ className = '', ...props }: ButtonHTMLAttributes<HTMLButtonElement>) {
  const sesl = useSesl();
  return <button type="button" {...props} className={sesl ? `ui-chip ui-recoil ${className}` : className || 'playground-chip'} data-smooth-corners data-smooth-effects />;
}
