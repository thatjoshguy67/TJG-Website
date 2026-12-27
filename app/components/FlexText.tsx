'use client';

import { useEffect, useRef } from 'react';
import type { AnimatedTextProps } from './AnimatedText';

const clamp = (value: number, limit = 1) => Math.max(-limit, Math.min(limit, value));

export default function FlexText({ waveOnEnter, text, className, style, inverse, condenseOnHover }: AnimatedTextProps) {
  const root = useRef<HTMLSpanElement>(null);
  const rest = inverse ? 700 : 400;

  useEffect(() => {
    const host = root.current;
    if (!host) return;
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    const letters = Array.from(host.querySelectorAll<HTMLElement>('.flex-glyph'));
    let previous: PointerEvent | undefined;
    let frame = 0;
    let velocity = 0;
    let releaseTimer = 0;
    let observer: IntersectionObserver | undefined;
    let wave: Animation[] = [];
    let entrancePending = condenseOnHover;

    function reset() {
      clearTimeout(releaseTimer);
      releaseTimer = 0;
      cancelAnimationFrame(frame);
      frame = velocity = 0;
      previous = undefined;
      for (const letter of letters) letter.removeAttribute('style');
      for (const animation of wave) animation.cancel();
      wave = [];
    }

    function paint() {
      frame = 0;
      if (!host || !previous) return;
      // Read all resting positions together. Wrapped lines respond independently.
      const { clientX, clientY } = previous;
      const cells = letters.map(letter => letter.parentElement!.getBoundingClientRect());
      const speed = Math.abs(velocity);
      letters.forEach((letter, index) => {
        const cell = cells[index];
        const distance = (cell.left + cell.width / 2 - clientX) / (cell.height * (1.05 + .48 * speed));
        const influence = clientY >= cell.top && clientY < cell.bottom
          ? Math.max(0, 1 - distance * distance) ** 2 : 0;
        const weight = Math.round(rest + influence * (inverse ? -365 - 120 * speed : 310 + 90 * speed));
        const width = condenseOnHover ? Math.max(90, Math.round(115 - 25 * influence))
          : Math.round(100 + (inverse ? 25 : 4) * influence ** 2);
        letter.style.fontVariationSettings = `"wght" ${weight}, "wdth" ${width}`;
      });
      if (speed > 0) {
        velocity = speed < .04 ? 0 : velocity * .78;
        frame = requestAnimationFrame(paint);
      }
    }

    function track(event: PointerEvent) {
      if (!host || motion.matches || !event.isPrimary) return;
      if (entrancePending) {
        entrancePending = false;
        for (const animation of host.getAnimations({ subtree: true })) {
          if (animation instanceof CSSAnimation && animation.animationName === 'hero-letter-in') animation.cancel();
        }
      }
      if (releaseTimer || wave.length) reset();
      if (previous) {
        const elapsed = Math.max(4, event.timeStamp - previous.timeStamp);
        velocity = clamp((event.clientX - previous.clientX) / elapsed / 1.4);
      }
      previous = event;
      if (!frame) frame = requestAnimationFrame(paint);
    }

    function release(event: PointerEvent) {
      // A quick tap can end before the first animation frame.
      if (previous && event.pointerType !== 'mouse') releaseTimer = window.setTimeout(reset, 160);
    }
    function leave() { if (!releaseTimer) reset(); }
    host.addEventListener('pointerdown', track);
    host.addEventListener('pointermove', track);
    host.addEventListener('pointerleave', leave);
    host.addEventListener('pointerup', release);
    host.addEventListener('pointercancel', reset);
    window.addEventListener('blur', reset);
    motion.addEventListener('change', reset);
    if (waveOnEnter) {
      observer = new IntersectionObserver(([entry]) => {
        if (!entry.isIntersecting) return;
        observer?.disconnect();
        if (!motion.matches && !previous) wave = letters.map((letter, index) =>
          letter.animate([
            { fontVariationSettings: `"wght" ${rest}, "ROND" 0, "wdth" 100` },
            { fontVariationSettings: `"wght" ${inverse ? 520 : 580}, "ROND" 95, "wdth" 100` },
            { fontVariationSettings: `"wght" ${rest}, "ROND" 0, "wdth" 100` },
          ], { duration: 480, delay: index * 65, easing: 'ease-in-out' }));
      });
      observer.observe(host);
    }
    return () => {
      reset();
      observer?.disconnect();
      host.removeEventListener('pointerdown', track);
      host.removeEventListener('pointermove', track);
      host.removeEventListener('pointerleave', leave);
      host.removeEventListener('pointerup', release);
      host.removeEventListener('pointercancel', reset);
      window.removeEventListener('blur', reset);
      motion.removeEventListener('change', reset);
    };
  }, [waveOnEnter, text, inverse, rest, condenseOnHover]);

  let glyphIndex = 0;
  const glyphCount = Array.from(text.replace(/\s/g, '')).length;
  // Keep real spaces between words so narrow layouts wrap at word boundaries.
  return <span ref={root} className={className} data-flex-text={inverse ? 'inverse' : 'normal'}
    data-condense={condenseOnHover ? text : undefined} style={{ fontWeight: rest, ...style }}>
    {text.split(/(\s+)/).map((word, index) => !word.trim() ? word : (
      <span key={index} className="flex-word">
        {Array.from(word, (char, position) => (
          <span key={position} className="flex-cell" data-rest={char}
            style={condenseOnHover ? {
              '--center-distance': Math.abs(2 * glyphIndex++ + 1 - glyphCount) / Math.max(1, glyphCount - 1),
            } as React.CSSProperties : undefined}>
            <span className="flex-glyph">{char}</span>
          </span>
        ))}
      </span>
    ))}
  </span>;
}
