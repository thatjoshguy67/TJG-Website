'use client'
import { useLayoutEffect, useId, useRef, useState, type ReactNode } from 'react'

export interface FilmstripProps {
  label: string
  items: readonly { src: string; alt: string; thumbnail?: string }[]
  value: number
  /** Show just the thumbnail rail when the host provides its own image viewer. */
  railOnly?: boolean
  onChange: (index: number) => void
}

export function Filmstrip({ label, items, value, onChange, railOnly = false }: FilmstripProps) {
  const rail = useRef<HTMLDivElement>(null)
  const drag = useRef<{ id: number; x: number; y: number } | null>(null)
  const index = Math.min(Math.max(value, 0), items.length - 1)
  const scrub = useRef<{ id: number; x: number; left: number } | null>(null)
  const fromScroll = useRef<number | null>(null)
  useLayoutEffect(() => {
    const list = rail.current
    const active = list?.querySelector<HTMLElement>('[aria-current=true]')
    if (!list || !active) return
    if (list.contains(document.activeElement)) active.focus({ preventScroll: true })
    // Let native momentum and scroll snapping finish without fighting the finger.
    if (fromScroll.current === index) {
      fromScroll.current = null
      return
    }
    fromScroll.current = null
    const center = () =>
      list.scrollTo({
        left:
          list.scrollLeft +
          active.getBoundingClientRect().left -
          list.getBoundingClientRect().left +
          (active.offsetWidth - list.clientWidth) / 2,
      })
    if (list.clientWidth) {
      center()
      return
    }
    // A closed dialog has no layout until showModal() runs.
    const observer = new ResizeObserver(() => {
      if (!list.clientWidth) return
      observer.disconnect()
      center()
    })
    observer.observe(list)
    return () => observer.disconnect()
  }, [index, items.length])
  const current = items[index]
  if (!current) return null
  function select(next: number) {
    if (next !== index && items[next]) onChange(next)
  }
  return (
    <div
      className="oneui-film"
      role="group"
      aria-label={label}
      onKeyDown={(e) => {
        const rtl = getComputedStyle(e.currentTarget).direction === 'rtl'
        const next = (
          {
            ArrowRight: index + (rtl ? -1 : 1),
            ArrowLeft: index + (rtl ? 1 : -1),
            Home: 0,
            End: items.length - 1,
          } as Record<string, number>
        )[e.key]
        if (next === undefined || e.altKey || e.metaKey || e.ctrlKey) return
        e.preventDefault()
        select(next)
      }}
    >
      {!railOnly && (
        <div
          className="oneui-film-stage"
          aria-live="polite"
          aria-atomic="true"
          onPointerDown={(e) => {
            if (e.button !== 0 || !e.isPrimary) return
            e.currentTarget.setPointerCapture(e.pointerId)
            drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY }
          }}
          onLostPointerCapture={(e) => {
            if (drag.current?.id === e.pointerId) drag.current = null
          }}
          onPointerCancel={() => {
            drag.current = null
          }}
          onPointerUp={(e) => {
            const start = drag.current
            if (!start || start.id !== e.pointerId) return
            drag.current = null
            const dx = e.clientX - start.x
            if (Math.abs(dx) < Math.max(28, Math.abs(e.clientY - start.y))) return
            const rtl = getComputedStyle(e.currentTarget).direction === 'rtl'
            select(index + (dx < 0 !== rtl ? 1 : -1))
          }}
        >
          <img key={current.src} draggable={false} src={current.src} alt={current.alt} />
        </div>
      )}
      <div
        className="oneui-film-rail"
        ref={rail}
        onScroll={(e) => {
          const list = e.currentTarget
          const step = list.firstElementChild?.clientWidth
          if (!step) return
          // End padding centres the first and last buttons, including in RTL.
          const next = Math.min(items.length - 1, Math.round(Math.abs(list.scrollLeft) / step))
          if (next !== index && next !== fromScroll.current) {
            fromScroll.current = next
            select(next)
          }
        }}
        onPointerDown={(e) => {
          if (e.pointerType === 'touch' || e.button !== 0 || !e.isPrimary) return
          scrub.current = { id: e.pointerId, x: e.clientX, left: e.currentTarget.scrollLeft }
        }}
        onPointerMove={(e) => {
          const start = scrub.current
          if (!start || start.id !== e.pointerId || !e.buttons) return
          const list = e.currentTarget
          const dx = e.clientX - start.x
          if (!list.hasPointerCapture(e.pointerId)) {
            if (Math.abs(dx) < 5) return
            list.setPointerCapture(e.pointerId)
            list.dataset.dragging = ''
          }
          list.scrollLeft = start.left - dx
        }}
        onLostPointerCapture={(e) => {
          if (scrub.current?.id !== e.pointerId) return
          scrub.current = null
          delete e.currentTarget.dataset.dragging
        }}
        onPointerUp={(e) => {
          if (!e.currentTarget.hasPointerCapture(e.pointerId)) scrub.current = null
        }}
        onPointerCancel={(e) => {
          scrub.current = null
          delete e.currentTarget.dataset.dragging
        }}
      >
        {items.map((item, i) => (
          <button
            type="button"
            key={i}
            tabIndex={index === i ? 0 : -1}
            aria-current={index === i}
            aria-label={`${i + 1} / ${items.length} · ${item.alt}`}
            onClick={() => select(i)}
          >
            <img src={item.thumbnail ?? item.src} alt="" draggable={false} loading="lazy" />
          </button>
        ))}
      </div>
    </div>
  )
}

export interface ExpandableActionRowProps {
  label: string
  description?: ReactNode
  avatar?: ReactNode
  expanded: boolean
  onChange: (expanded: boolean) => void
  actions: readonly { label: string; icon: ReactNode; onClick: () => void; disabled?: boolean }[]
}
export function ExpandableActionRow({
  label,
  description,
  avatar,
  expanded,
  onChange,
  actions,
}: ExpandableActionRowProps) {
  const id = useId()
  const trigger = useRef<HTMLButtonElement>(null)
  const portrait = useRef<HTMLSpanElement>(null)
  const previous = useRef(expanded)
  useLayoutEffect(() => {
    const changed = previous.current !== expanded
    previous.current = expanded
    const node = portrait.current
    if (!changed || !node?.animate || !window.matchMedia('(prefers-reduced-motion: no-preference)').matches)
      return
    // Contacts fades between two photo slots. Reuse one avatar so custom content mounts once.
    const start = expanded ? '0px' : 'calc(100% - 44px)'
    const end = expanded ? 'calc(100% - 44px)' : '0px'
    const faded = { opacity: 0, transform: 'scale(.85)', filter: 'blur(5px)' }
    const animation = node.animate(
      [
        { insetInlineStart: start, opacity: 1, transform: 'scale(1)', filter: 'blur(0px)' },
        { ...faded, insetInlineStart: start, offset: 0.4 },
        { ...faded, insetInlineStart: end, offset: 0.5 },
        { insetInlineStart: end, opacity: 1, transform: 'scale(1)', filter: 'blur(0px)' },
      ],
      { duration: 400 },
    )
    return () => animation.cancel()
  }, [expanded])
  return (
    <div
      className="oneui-action-card"
      onKeyDown={(e) => {
        if (e.key === 'Escape' && expanded) {
          e.preventDefault()
          e.stopPropagation()
          trigger.current?.focus()
          onChange(false)
        }
      }}
    >
      <button
        ref={trigger}
        type="button"
        aria-expanded={expanded}
        aria-controls={id}
        onClick={() => onChange(!expanded)}
      >
        <span className="oneui-contact-header">
          {avatar && (
            <span ref={portrait} className="oneui-contact-avatar" aria-hidden="true">
              {avatar}
            </span>
          )}
          <span className="oneui-contact-text">
            <span className="oneui-contact-name">{label}</span>
            {description && (
              <span className="oneui-contact-detail" aria-hidden={!expanded}>
                <small>{description}</small>
              </span>
            )}
          </span>
        </span>
      </button>
      <div id={id} role="group" aria-label={label} inert={!expanded} aria-hidden={!expanded}>
        <div className="oneui-action-clip">
          <div className="oneui-contact-actions">
            {actions.map((a) => (
              <button
                key={a.label}
                type="button"
                title={a.label}
                aria-label={a.label}
                disabled={a.disabled}
                onClick={a.onClick}
              >
                <span aria-hidden="true">{a.icon}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

export interface IconTabsProps<T extends string = string> {
  label: string
  items: readonly { label: string; value: T; icon: ReactNode; disabled?: boolean }[]
  value: T
  onChange: (value: T) => void
}
/** Single-choice view selector, matching Tabs' native radio semantics. */
export function IconTabs<T extends string>({ label, items, value, onChange }: IconTabsProps<T>) {
  const name = useId()
  const [interacted, setInteracted] = useState(false)
  return (
    <div
      className="oneui-icon-tabs"
      data-interacted={interacted || undefined}
      role="radiogroup"
      aria-label={label}
    >
      {items.map((item) => (
        <label key={item.value} title={item.label}>
          <input
            type="radio"
            name={name}
            aria-label={item.label}
            checked={value === item.value}
            disabled={item.disabled}
            onChange={() => {
              setInteracted(true)
              onChange(item.value)
            }}
          />
          <span aria-hidden="true">{item.icon}</span>
        </label>
      ))}
    </div>
  )
}
