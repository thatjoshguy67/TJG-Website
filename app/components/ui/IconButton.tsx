import type { ComponentPropsWithRef } from 'react';

/** Preserve the trigger ref, keyboard handling and aria attributes supplied by Menu. */
export function IconButton({ className = 'top-app-bar-icon', ...props }:
  ComponentPropsWithRef<'button'> & { 'aria-label': string }) {
  return <button type="button" data-pressable="" {...props} className={className} />;
}
