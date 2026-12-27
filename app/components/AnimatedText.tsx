"use client";
import { useRef, useEffect } from "react";
import { useFlexEffects } from './ThemeProvider';
import FlexText from './FlexText';

export interface AnimatedTextProps {
  text: string;
  className?: string;
  style?: React.CSSProperties;
  inverse?: boolean; // Start bold and lighten the letters under the pointer.
  waveOnEnter?: boolean;
  condenseOnHover?: boolean;
}

export default function AnimatedText(props: AnimatedTextProps) {
  const flexEffects = useFlexEffects();
  if (flexEffects) return <FlexText {...props} />;
  return <WeightText {...props} />;
}

function WeightText({ text, className, style, inverse = false }: AnimatedTextProps) {
  const charRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const isTouching = useRef(false);
  const frame = useRef(0);
  const pointer = useRef({ x: 0, y: 0 });

  useEffect(() => () => {
    cancelAnimationFrame(frame.current);
    frame.current = 0;
  }, [text, inverse]);

  const reset = () => {
    cancelAnimationFrame(frame.current);
    frame.current = 0;
    for (const letter of charRefs.current) {
      if (letter) letter.style.fontWeight = inverse ? '700' : '400';
    }
  };

  const updatePosition = (clientX: number, clientY: number) => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    pointer.current = { x: clientX, y: clientY };
    if (frame.current) return;
    frame.current = requestAnimationFrame(() => {
      frame.current = 0;
      const { x, y } = pointer.current;
      let closest = 0, minimum = Infinity;
      // Width changes during the weight transition. Read live positions once
      // per frame, before applying any writes.
      charRefs.current.forEach((letter, index) => {
        if (!letter) return;
        const rect = letter.getBoundingClientRect();
        const distance = (x - rect.left - rect.width / 2) ** 2 + (y - rect.top - rect.height / 2) ** 2;
        if (distance < minimum) { minimum = distance; closest = index; }
      });
      charRefs.current.forEach((letter, index) => {
        if (!letter) return;
        const step = Math.min(5, Math.abs(index - closest));
        letter.style.fontWeight = String(inverse ? 200 + step * 100 : 900 - step * 100);
        letter.style.transition = 'font-weight 0.15s ease-out';
      });
    });
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!isTouching.current) {
      updatePosition(e.clientX, e.clientY);
    }
  };

  const handleMouseLeave = () => {
    if (!isTouching.current) {
      reset();
    }
  };

  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    isTouching.current = true;
    const touch = e.touches[0];
    if (touch) {
      updatePosition(touch.clientX, touch.clientY);
    }
  };

  const handleTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    const touch = e.touches[0];
    if (touch) {
      updatePosition(touch.clientX, touch.clientY);
    }
  };

  const handleTouchEnd = () => {
    isTouching.current = false;
    reset();
  };

  return (
    <div
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      onTouchCancel={handleTouchEnd}
      className={className}
      style={{ display: 'inline-block', cursor: 'default', touchAction: 'pan-y', ...style }}
    >
      {text.split('').map((char, index) => (
        <span
          key={index}
          ref={(el) => {
            charRefs.current[index] = el;
          }}
          style={{
            display: 'inline-block',
            fontFamily: 'var(--one-ui-sans)',
            fontWeight: inverse ? 700 : 400,
            transition: 'font-weight 0.1s ease-out',
            '--animated-text-character-index': index,
          } as React.CSSProperties & { '--animated-text-character-index': number }}
        >
          {char === ' ' ? '\u00A0' : char}
        </span>
      ))}
    </div>
  );
}
