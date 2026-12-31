'use client';

import { useLayoutEffect, useRef } from 'react';
import SearchShortcutChip from '../SearchShortcutChip';
import './SearchSuggestion.css';

/** Keep the real placeholder and Tab completion in sync while the hint moves. */
export default function SearchSuggestion({ text, complete }: { text: string; complete: boolean }) {
  const last = useRef(text);
  const outgoing = useRef<HTMLSpanElement>(null);
  const current = useRef<HTMLSpanElement>(null);

  useLayoutEffect(() => {
    const previous = last.current;
    last.current = text;
    const from = outgoing.current;
    const to = current.current;
    if (previous === text || !from || !to || matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    from.textContent = previous;
    const chip = to.nextElementSibling;
    // Measure once at the current font size. Flex owns the final placement,
    // including when the field is too narrow for the whole suggestion.
    const delta = chip ? from.offsetWidth - to.offsetWidth : 0;
    const animations = [
      from.animate([{ opacity: 1 }, { opacity: 0, transform: 'translateY(-5px)' }],
        { duration: 110, easing: 'ease-in' }),
      to.animate([{ opacity: 0, transform: 'translateY(5px)' }, { opacity: 1, transform: 'none' }],
        { duration: 180, delay: delta < 0 ? 150 : 95, easing: 'ease-out', fill: 'backwards' }),
    ];
    if (chip && delta) {
      const shift = to.matches(':dir(rtl)') ? -delta : delta;
      animations.push(chip.animate([{ transform: `translateX(${shift}px)` }, { transform: 'none' }],
        { duration: 225, delay: delta > 0 ? 95 : 0, easing: 'cubic-bezier(.2,0,0,1)', fill: 'backwards' }));
    }
    return () => animations.forEach(animation => animation.cancel());
  }, [text]);

  return <span className="search-suggestion">
    <span ref={outgoing} className="search-suggestion-text" aria-hidden="true" />
    <span ref={current} className="search-suggestion-text" aria-hidden="true">{text}</span>
    {complete && <SearchShortcutChip focused canComplete />}
  </span>;
}
