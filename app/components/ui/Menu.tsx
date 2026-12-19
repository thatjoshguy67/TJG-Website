'use client';

import { Fragment, useEffect, useId, useLayoutEffect, useRef, useState, type ButtonHTMLAttributes, type ReactNode, type Ref } from 'react';
import { useOverlayDismiss } from './useOverlayDismiss';
import { useExitCompletion } from './useExitCompletion';
import { createPortal } from 'react-dom';
import { Selected } from '@thatjoshguy/oneui-icons';
import { useSesl } from '../ThemeProvider';
import SwitchIndicator from './SwitchIndicator';
import { useAnchoredPosition, type AnchoredPlacement } from './useAnchoredPosition';

export type MenuItem = {
  id: string;
  label: ReactNode;
  kind?: 'action' | 'checkbox' | 'radio';
  checked?: boolean;
  disabled?: boolean;
  href?: string;
  /** Starts a new group: a divider (after the first group) and an optional header. */
  section?: string | true;
  icon?: ReactNode;
  trailing?: ReactNode;
  switchIndicator?: boolean;
  keepOpen?: boolean;
  onSelect: () => void;
};
export type MenuTriggerProps = ButtonHTMLAttributes<HTMLButtonElement> & { ref: Ref<HTMLButtonElement> };

const ITEM_SELECTOR = '[role^="menuitem"]:not(:disabled)';

export default function Menu({ label, items, trigger, status, placement = 'bottom-end', legacyClassName = 'post-options-menu', legacyItemClassName }: {
  label: string;
  /** Panel and item classes used while the SESL redesign flag is off. */
  legacyClassName?: string;
  legacyItemClassName?: string;
  items: MenuItem[];
  status?: ReactNode;
  placement?: Extract<AnchoredPlacement, 'bottom-end' | 'bottom-start' | 'overlap'>;
  trigger: (props: MenuTriggerProps) => ReactNode;
}) {
  const sesl = useSesl();
  const id = useId();
  const anchor = useRef<HTMLButtonElement>(null);
  const frame = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const firstFocus = useRef<'first' | 'last'>('first');
  const [open, setOpen] = useState(false);
  const [closing, setClosing] = useState(false);
  const [portalHost, setPortalHost] = useState<HTMLElement | null>(null);
  // A filtered dialog establishes a new containing block and clips descendants.
  // Keep the menu inside the modal focus scope but position it in the top layer.
  const inDialog = sesl && portalHost?.tagName === 'DIALOG';
  useLayoutEffect(() => {
    if (open && inDialog) frame.current?.showPopover?.();
  }, [open, inDialog]);
  const position = useAnchoredPosition(open, anchor, panel, placement);
  const positioned = !!position;

  const show = () => { setPortalHost(anchor.current?.closest('dialog') ?? document.body); setClosing(false); setOpen(true); };
  const close = (restore = false) => {
    if (!open || closing) return;
    setClosing(true);
    if (restore) anchor.current?.focus({ preventScroll: true });
  };

  useOverlayDismiss(open && !closing, panel, () => close(true));
  useExitCompletion(sesl ? frame : panel, closing, () => {
    setOpen(false);
    setClosing(false);
  });

  useLayoutEffect(() => {
    // Position before paint. Toggling CSS visibility here can delay focus
    // until the next frame, even with reduced motion enabled.
    if (!open || closing || !positioned) return;
    const buttons = panel.current?.querySelectorAll<HTMLElement>(ITEM_SELECTOR);
    const selected = panel.current?.querySelector<HTMLElement>('[role="menuitemradio"][aria-checked="true"]:not(:disabled)');
    (firstFocus.current === 'last' ? buttons?.[buttons.length - 1] : selected ?? buttons?.[0])?.focus();
  }, [open, closing, positioned]);

  useEffect(() => {
    if (!open || closing) return;
    const outside = (event: PointerEvent) => {
      if (!panel.current?.contains(event.target as Node) && !anchor.current?.contains(event.target as Node)) setClosing(true);
    };
    document.addEventListener('pointerdown', outside);
    return () => document.removeEventListener('pointerdown', outside);
  }, [open, closing]);

  const origin = `${position?.above ? 'bottom' : 'top'} ${placement === 'bottom-end' ? 'right' : 'left'}`;
  const coordinates = { left: position?.left ?? 0, top: position?.top ?? 0 };
  const menu = open && (
    <div ref={panel} id={id} role="menu" aria-label={label} className={sesl ? 'ui-menu ui-surface-floating' : legacyClassName} data-smooth-corners={sesl || undefined}
      data-placement={placement} data-state={sesl ? undefined : closing ? 'closed' : 'open'}
      style={sesl ? undefined : { ...coordinates, position: 'fixed', right: 'auto', bottom: 'auto' }}
      onBlur={event => { if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) close(); }}
      onKeyDown={event => {
        const buttons = Array.from(panel.current?.querySelectorAll<HTMLElement>(ITEM_SELECTOR) ?? []);
        const index = buttons.indexOf(document.activeElement as HTMLElement);
        if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); close(true); }
        if (event.key === 'Tab') {
          event.preventDefault();
          const scope = anchor.current?.closest('dialog') ?? document;
          const focusable = Array.from(scope.querySelectorAll<HTMLElement>('a[href], button, input, select, textarea, [tabindex="0"]'))
            .filter(element => !panel.current?.contains(element) && !element.matches(':disabled, [inert]') && element.getClientRects().length > 0);
          const current = anchor.current ? focusable.indexOf(anchor.current) : -1;
          const next = focusable[current + (event.shiftKey ? -1 : 1)];
          close(); (next ?? anchor.current)?.focus({ preventScroll: true });
        }
        if (['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) {
          event.preventDefault();
          const next = event.key === 'Home' ? 0 : event.key === 'End' ? buttons.length - 1 : (index + (event.key === 'ArrowDown' ? 1 : -1) + buttons.length) % buttons.length;
          buttons[next]?.focus();
        } else if (event.key.length === 1 && !event.ctrlKey && !event.metaKey && event.key !== ' ') {
          const ordered = [...buttons.slice(index + 1), ...buttons.slice(0, index + 1)];
          const match = ordered.find(button => button.textContent?.trim().toLocaleLowerCase().startsWith(event.key.toLocaleLowerCase()));
          if (match) { event.preventDefault(); match.focus(); }
        }
      }}>
      {items.map((item, index) => {
        if (!sesl) {
          const legacyIndicator = item.switchIndicator ? <span className="post-options-switch" data-on={!!item.checked} aria-hidden="true" />
            : item.checked ? <Selected size={20} color="var(--accent)" aria-hidden="true" /> : null;
          const legacyProps = {
            tabIndex: -1, className: legacyItemClassName, 'data-selected': legacyItemClassName ? !!item.checked : undefined,
            role: item.kind === 'checkbox' ? 'menuitemcheckbox' : item.kind === 'radio' ? 'menuitemradio' : 'menuitem',
            'aria-checked': item.kind && item.kind !== 'action' ? !!item.checked : undefined,
            onClick: () => { item.onSelect(); if (!item.keepOpen) close(true); },
          };
          const legacyContent = <>{item.icon ? <span className="post-options-action-label">{item.icon}{item.label}</span> : item.label}{item.trailing}{legacyIndicator}</>;
          return <Fragment key={item.id}>
            {item.section && index > 0 && <div className="post-options-separator" role="separator" />}
            {typeof item.section === 'string' && <div className="post-options-label" role="presentation">{item.section}</div>}
            {item.href && !item.disabled ? <a {...legacyProps} href={item.href}>{legacyContent}</a> : <button {...legacyProps} type="button" disabled={item.disabled}>{legacyContent}</button>}
          </Fragment>;
        }
        const indicator = item.switchIndicator ? <SwitchIndicator checked={!!item.checked} /> : item.kind === 'radio' || item.checked ? (item.checked ? <Selected size={20} className="ui-menu-item-check" color="currentColor" aria-hidden="true" /> : null) : null;
        const content = <span className="ui-menu-item-content">
          {item.icon && <span className="ui-menu-item-icon" aria-hidden="true">{item.icon}</span>}
          <span className="ui-menu-item-label">{item.label}</span>
          {item.trailing && <span className="ui-menu-item-trailing">{item.trailing}</span>}
          {indicator}
        </span>;
        const props = {
          tabIndex: -1, className: 'ui-menu-item',
          role: item.kind === 'checkbox' ? 'menuitemcheckbox' : item.kind === 'radio' ? 'menuitemradio' : 'menuitem',
          'aria-checked': item.kind && item.kind !== 'action' ? !!item.checked : undefined,
          onClick: () => { item.onSelect(); if (!item.keepOpen) close(true); },
        };
        return <Fragment key={item.id}>
          {item.section && index > 0 && <div className="ui-menu-divider" role="separator" />}
          {typeof item.section === 'string' && <div className="ui-menu-label" role="presentation">{item.section}</div>}
          {item.href && !item.disabled ? <a {...props} href={item.href}>{content}</a> : <button {...props} type="button" disabled={item.disabled}>{content}</button>}
        </Fragment>;
      })}
      <div className={sesl ? 'ui-menu-status' : 'post-options-status'} role="status">{status}</div>
    </div>
  );

  return <>
    {trigger({
      ref: anchor, type: 'button', 'aria-haspopup': 'menu', 'aria-expanded': open && !closing, 'aria-controls': open ? id : undefined,
      onClick: () => { firstFocus.current = 'first'; if (open && !closing) close(); else show(); },
      onKeyDown: event => {
        if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
          event.preventDefault(); firstFocus.current = event.key === 'ArrowUp' ? 'last' : 'first'; show();
        }
      },
    })}
    {/* The smoothed panel clips its own shadow, so the frame carries it. */}
    {open && portalHost && createPortal(sesl
      ? <div ref={frame} popover={inDialog ? "manual" : undefined} className="ui-menu-frame" data-closing={closing || undefined}
          style={{ ...coordinates, transformOrigin: origin }}>{menu}</div>
      : menu, portalHost)}
  </>;
}
