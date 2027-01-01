'use client';

import Link from 'next/link';
import { CategoryHeader as Header, RowContent as ContentLayout } from '@thatjoshguy/oneui/composition';
import { useId, type AnchorHTMLAttributes, type ButtonHTMLAttributes, type HTMLAttributes, type ReactNode, type ComponentPropsWithRef } from 'react';
import { CompoundInput } from './CompoundInput';
import { Badge } from './Controls';
import Switch from '../Switch';
import { useSesl } from '../ThemeProvider';
import { FitTitle } from '../FlexTypography';
import Menu from './Menu';
import { OPEN_TRANSITION } from './transitionTypes';

type Content = { label: ReactNode; description?: ReactNode; value?: ReactNode; leading?: ReactNode; trailing?: ReactNode; dot?: boolean; fitLabel?: boolean };

function RowContent({ label, description, value, leading, trailing, dot, fitLabel, labelId, descriptionId, before }: Content & { labelId?: string; descriptionId?: string; before?: ReactNode }) {
  const sesl = useSesl();
  if (!sesl) return <>
    {before}
    {leading}
    <div className="list-item-content">
      <div className="body-text" id={labelId}>{label}</div>
      {(value != null || description) && <div className="information-wrapper">
        {value != null && <div className="information" style={{ color: 'var(--accent)' }}>{value}</div>}
        {description && <div className="information" id={descriptionId}>{description}</div>}
      </div>}
    </div>
    {trailing}
  </>;
  const title = <>{label}{dot && <Badge dot />}</>;
  return <ContentLayout before={before} leading={leading} trailing={trailing} value={value}
    label={fitLabel ? <FitTitle as="span">{title}</FitTitle> : title} labelId={labelId}
    description={description} descriptionId={descriptionId}
    classes={{ root: 'ui-row-inner', leading: 'ui-row-leading', copy: 'ui-row-content',
      title: 'ui-row-title', value: 'ui-row-value', description: 'ui-row-summary', trailing: 'ui-row-trailing' }} />;
}

function LegacyChevron() {
  return <>
    <div className="list-item-separator" />
    <svg data-icon-motion="chevron" width="8" height="14" viewBox="0 0 8 14" fill="none" aria-hidden="true">
      <path d="M1 1L7 7L1 13" stroke="var(--secondary)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  </>;
}

/** PreferenceCategory title. Without children it is the empty category spacer. */
export function CategoryHeader({ children, id, as: Tag = 'h2', action, summary }: {
  children?: ReactNode; id?: string; as?: 'h2' | 'h3'; action?: ReactNode; summary?: ReactNode;
}) {
  const sesl = useSesl();
  if (!sesl) return children ? <div className="section-header"><Tag className="title" id={id}>{children}</Tag></div> : <div className="section-header" />;
  if (!children && !action && !summary) return <div className="ui-subheader" aria-hidden="true" />;
  return <Header as={Tag} id={id} title={children} summary={summary} headerAction={action}
    classes={{ root: 'ui-category-header', title: 'ui-subheader', summary: 'ui-caption' }} />;
}

/** SeslListCaption: explanatory text below a group. */
export function Caption({ children, id }: { children: ReactNode; id?: string }) {
  const sesl = useSesl();
  if (!sesl) return <div className="information-wrapper" style={{ padding: 'var(--padding-xll)' }}><div className="information" id={id}>{children}</div></div>;
  return <p className="ui-caption" id={id}>{children}</p>;
}

export function ItemGroup({ className = '', children, ...props }: ComponentPropsWithRef<'div'>) {
  const sesl = useSesl();
  return <div {...props} className={`${sesl ? 'ui-group' : 'list-group'} ${className}`} data-smooth-corners>{children}</div>;
}

/** Category header, rounded group and optional caption as one unit. */
export function ItemSection({ title, caption, children, className, headerAction, summary, ...props }: Omit<HTMLAttributes<HTMLDivElement>, 'title'> & {
  title?: ReactNode; caption?: ReactNode; headerAction?: ReactNode; summary?: ReactNode;
}) {
  const id = useId();
  return <>
    <CategoryHeader action={headerAction} summary={summary} id={title ? `${id}-title` : undefined}>{title}</CategoryHeader>
    <ItemGroup {...props} className={className} aria-labelledby={title ? `${id}-title` : props['aria-labelledby']}>{children}</ItemGroup>
    {caption && <Caption>{caption}</Caption>}
  </>;
}

export function InformationRow({ as: Tag = 'div', label, description, value, leading, trailing, dot, className = '', ...props }: Content & { as?: 'li' | 'div' } & Omit<HTMLAttributes<HTMLElement>, 'children'>) {
  const sesl = useSesl();
  return <Tag {...props} className={`${sesl ? 'ui-row' : 'list'} ${className}`} style={sesl ? props.style : { cursor: 'default', ...props.style }} data-row-kind="information">
    <RowContent {...{ label, description, value, leading, trailing, dot }} />
  </Tag>;
}

/** PreferenceScreen: opens a destination. One UI shows no chevron on these rows. */
export function NavigationRow({ label, description, value, leading, trailing, dot, fitLabel, className = '', href, prefetch, transitionTypes = OPEN_TRANSITION, ...props }: Content & Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'children'> & { href: string; prefetch?: boolean; transitionTypes?: string[] }) {
  const sesl = useSesl();
  const content = <RowContent {...{ label, description, value, leading, dot, fitLabel }} trailing={sesl ? trailing : <>{trailing}<LegacyChevron /></>} />;
  const attributes = { ...props, className: `${sesl ? 'ui-row ui-row-interactive' : 'list'} ${className}`, 'data-row-kind': 'navigation', 'data-smooth-corners': true };
  return href.startsWith('/') && !href.startsWith('//')
    ? <Link {...attributes} href={href} prefetch={prefetch} transitionTypes={sesl ? transitionTypes : undefined}>{content}</Link>
    : <a {...attributes} href={href}>{content}</a>;
}

export function ActionRow({ label, description, value, leading, trailing, dot, className = '', ...props }: Content & Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children' | 'value'>) {
  const sesl = useSesl();
  return <button type="button" {...props} className={`${sesl ? 'ui-row ui-row-interactive' : 'list'} ${className}`} data-row-kind="action" data-smooth-corners>
    <RowContent {...{ label, description, value, leading, trailing, dot }} />
  </button>;
}

/** SeslDropDownPreference: the whole row opens the choices; the summary shows the current value. */
export function ChoiceRow<T extends string | number | boolean>({ label, description, leading, options, value, onChange, className = '', menuLabel }: Omit<Content, 'value' | 'trailing'> & {
  options: ReadonlyArray<{ value: T; label: string }>; value: T; onChange: (value: T) => void; className?: string; menuLabel?: string;
}) {
  const sesl = useSesl();
  const current = options.find(option => option.value === value)?.label;
  const name = menuLabel ?? (typeof label === 'string' ? label : 'Options');
  const items = options.map(option => ({ id: String(option.value), label: option.label, kind: 'radio' as const, checked: option.value === value, onSelect: () => onChange(option.value) }));
  if (!sesl) return <div className={`list ${className}`} style={{ cursor: 'default' }} data-row-kind="choice">
    <RowContent {...{ label, description, leading }} />
    <Menu label={name} items={items} trigger={props => <button {...props} className="reading-layout-trigger" aria-label={`${name}: ${current}`}>
      {current}<svg data-icon-motion="down" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="m6 9 6 6 6-6" /></svg>
    </button>} legacyClassName="reading-layout-menu" />
  </div>;
  return <Menu label={name} placement="bottom-start" items={items}
    trigger={props => <button {...props} className={`ui-row ui-row-interactive ${className}`} data-row-kind="choice" data-smooth-corners>
      <RowContent {...{ label, description, leading }} value={current} />
    </button>} />;
}

export function SwitchRow({ id, label, description, leading, checked, onChange, disabled = false, dot, className = '' }: {
  id: string; label: ReactNode; description?: ReactNode; leading?: ReactNode; checked: boolean; dot?: boolean;
  onChange: (checked: boolean) => void; disabled?: boolean; className?: string;
}) {
  const sesl = useSesl();
  return <label htmlFor={id} className={`${sesl ? 'ui-row ui-row-interactive' : 'list'} ${className}`} data-row-kind="switch" aria-disabled={disabled || undefined} data-smooth-corners
    style={sesl ? undefined : { cursor: disabled ? 'default' : 'pointer', opacity: disabled ? .45 : undefined }}>
    {(() => {
      const control = <Switch id={id} checked={checked} onChange={onChange} disabled={disabled} ariaLabelledBy={`${id}-label`} ariaDescribedBy={description ? `${id}-description` : undefined} />;
      const ids = { labelId: `${id}-label`, descriptionId: description ? `${id}-description` : undefined };
      return sesl ? <RowContent {...{ label, description, leading, dot }} {...ids} trailing={control} />
        : <><RowContent {...{ label, description, leading, dot }} {...ids} />{control}</>;
    })()}
  </label>;
}

export function RadioRow({ name, value, label, description, checked, onChange, disabled }: {
  name: string; value: string; label: ReactNode; description?: ReactNode; checked: boolean; onChange: () => void; disabled?: boolean;
}) {
  const sesl = useSesl();
  return <label className={sesl ? 'ui-row ui-row-interactive' : 'list'} data-row-kind="radio" aria-disabled={disabled || undefined}>
    <RowContent label={label} description={description}
      before={<CompoundInput type="radio" name={name} value={value} checked={checked} onChange={onChange} disabled={disabled} />} />
  </label>;
}

/** Split preference. The primary target opens details independently of the toggle. */
export function SwitchScreenRow({ id, label, description, checked, onChange, onOpen }: {
  id: string; label: string; description?: string; checked: boolean;
  onChange: (value: boolean) => void; onOpen: () => void;
}) {
  return <div className="ui-row ui-split" data-row-kind="switch-screen">
    <ActionRow label={label} description={description} aria-haspopup="dialog" onClick={onOpen} />
    <span className="ui-row-trailing">
      <Switch id={id} checked={checked} onChange={onChange} ariaLabel={label} asLabel />
    </span>
  </div>;
}

export function CheckboxRow({ label, description, value, checked, onChange, disabled, placement = 'start' }: {
  label: ReactNode; description?: ReactNode; value?: ReactNode; checked: boolean;
  onChange: (value: boolean) => void; disabled?: boolean; placement?: 'start' | 'end';
}) {
  const check = <CompoundInput type="checkbox" checked={checked} disabled={disabled}
    onChange={event => onChange(event.currentTarget.checked)} />;
  return <label className="ui-row ui-row-interactive" data-row-kind="checkbox" aria-disabled={disabled || undefined}>
    <RowContent label={label} description={description} value={value}
      before={placement === 'start' && check} trailing={placement === 'end' && check} />
  </label>;
}
