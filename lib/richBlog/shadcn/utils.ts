import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

/** Keep shadcn utilities scoped to these sections, without a global reset. */
export function cn(...inputs: ClassValue[]) {
  const values = clsx(inputs).split(/\s+/).map(value => value.replace(/^rb:/, ''));
  return twMerge(values.join(' ')).split(/\s+/).map(value => value === 'rb-shadcn' || /^(rich-blog|admin-rich)/.test(value) ? value : `rb:${value}`).join(' ');
}
