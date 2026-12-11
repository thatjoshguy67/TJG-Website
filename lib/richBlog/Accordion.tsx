'use client';

import { useId, useState, type ComponentType, type HTMLAttributes, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { ArrowDown } from '@thatjoshguy/oneui-icons';
import type { AccordionBlock } from './types';

type RowProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children' | 'value'> & { label: ReactNode; trailing?: ReactNode };
export type AccordionUi = { Group: ComponentType<HTMLAttributes<HTMLDivElement>>; Row: ComponentType<RowProps>; Header: ComponentType<{ children?: ReactNode; id?: string }> };
export function SectionHeader({ children, id }: { children?: ReactNode; id?: string }) {
  return <h2 className="ui-subheader" id={id}>{children}</h2>;
}
const previewUi: AccordionUi = {
  Header: SectionHeader,
  Group: ({ className = '', ...props }) => <div {...props} className={`ui-group ${className}`} />,
  Row: ({ label, trailing, className = '', ...props }) => <button type="button" {...props} className={`ui-row ui-row-interactive ${className}`}><span className="ui-row-inner"><span className="ui-row-content"><span className="ui-row-title">{label}</span></span><span className="ui-row-trailing">{trailing}</span></span></button>,
};

/** The site supplies its existing ItemGroup and ActionRow components. */
export function Accordion({ block, ui = previewUi }: { block: AccordionBlock; ui?: AccordionUi }) {
  const id = useId();
  const items = block.items || [];
  const [open, setOpen] = useState<string[]>(() => items.filter(item => item.initiallyOpen).map(item => item._key).slice(0, block.multipleOpen ? undefined : 1));
  const { Group, Row, Header } = ui;
  return <section className="rich-blog-accordion" data-rich-block="accordion" aria-label={block.title || 'Expandable sections'}>
    {block.title && <Header id={`${id}-title`}>{block.title}</Header>}
    <Group aria-labelledby={block.title ? `${id}-title` : undefined}>{items.map((item, index) => {
      const expanded = open.includes(item._key), triggerId = `${id}-${index}-trigger`, panelId = `${id}-${index}-panel`;
      return <div key={item._key} className="rich-blog-accordion-item">
        <Row id={triggerId} label={item.title} aria-expanded={expanded} aria-controls={panelId} data-accordion-trigger onClick={() => setOpen(current => current.includes(item._key) ? current.filter(key => key !== item._key) : block.multipleOpen ? [...current, item._key] : [item._key])}
          onKeyDown={event => {
            if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) return;
            event.preventDefault();
            const triggers = [...event.currentTarget.closest('.rich-blog-accordion')!.querySelectorAll<HTMLButtonElement>('[data-accordion-trigger]')];
            const next = event.key === 'Home' ? 0 : event.key === 'End' ? triggers.length - 1 : (index + (event.key === 'ArrowDown' ? 1 : -1) + triggers.length) % triggers.length;
            triggers[next]?.focus();
          }} trailing={<ArrowDown className={expanded ? 'is-expanded' : ''} size={20} color="currentColor" aria-hidden="true" />} />
        <div id={panelId} role="region" aria-labelledby={triggerId} hidden={!expanded} className="rich-blog-accordion-panel">{item.text}</div>
      </div>;
    })}</Group>
    {block.caption && <p className="ui-caption">{block.caption}</p>}
  </section>;
}
