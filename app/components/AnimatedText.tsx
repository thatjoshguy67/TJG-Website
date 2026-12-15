"use client";
import { useState, useRef, useEffect } from "react";
import { useTheme } from './ThemeProvider';
import FlexText from './FlexText';

export interface AnimatedTextProps {
  text: string;
  className?: string;
  style?: React.CSSProperties;
  inverse?: boolean; // Start bold and lighten the letters under the pointer.
  waveOnEnter?: boolean;
}

export default function AnimatedText(props: AnimatedTextProps) {
  const { flexEffects } = useTheme();
  if (flexEffects) return <FlexText {...props} />;
  return <WeightText {...props} />;
}

function WeightText({ text, className, style, inverse = false }: AnimatedTextProps) {
  const [pointerPosition, setPointerPosition] = useState<{ x: number; y: number } | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const charRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const isTouching = useRef(false);

  const updatePosition = (clientX: number, clientY: number) => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    if (containerRef.current) {
      const rect = containerRef.current.getBoundingClientRect();
      setPointerPosition({
        x: clientX - rect.left,
        y: clientY - rect.top,
      });
    }
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!isTouching.current) {
      updatePosition(e.clientX, e.clientY);
    }
  };

  const handleMouseLeave = () => {
    if (!isTouching.current) {
      setPointerPosition(null);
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
    setPointerPosition(null);
  };

  useEffect(() => {
    if (!pointerPosition) {
      // Reset all weights when pointer leaves
      const resetWeight = inverse ? '700' : '400';
      charRefs.current.forEach((charRef) => {
        if (charRef) {
          charRef.style.fontWeight = resetWeight;
        }
      });
      return;
    }

    // Find the closest character to the pointer position
    let closestIndex = 0;
    let minDistance = Infinity;

    const containerRect = containerRef.current?.getBoundingClientRect();
    if (!containerRect) return;
    charRefs.current.forEach((charRef, index) => {
      if (!charRef) return;

      const charRect = charRef.getBoundingClientRect();
      
      // Get center position of the character relative to panel
      const charCenterX = charRect.left - containerRect.left + charRect.width / 2;
      const charCenterY = charRect.top - containerRect.top + charRect.height / 2;
      
      // Calculate distance from pointer to character center
      const distance = Math.sqrt(
        Math.pow(pointerPosition.x - charCenterX, 2) + 
        Math.pow(pointerPosition.y - charCenterY, 2)
      );
      
      if (distance < minDistance) {
        minDistance = distance;
        closestIndex = index;
      }
    });

    // Apply font-weight based on character position relative to closest
    charRefs.current.forEach((charRef, index) => {
      if (!charRef) return;

      const distanceFromClosest = Math.abs(index - closestIndex);
      
      let weight: number;
      
      if (inverse) {
        // Inverse mode: starts at 700 (furthest), decreases to 200 (hovered)
        weight = 700; // Base weight (furthest away)
        if (distanceFromClosest === 0) {
          weight = 200; // Hovered character
        } else if (distanceFromClosest === 1) {
          weight = 300; // 1 position away
        } else if (distanceFromClosest === 2) {
          weight = 400; // 2 positions away
        } else if (distanceFromClosest === 3) {
          weight = 500; // 3 positions away
        } else if (distanceFromClosest === 4) {
          weight = 600; // 4 positions away
        }
        // Characters further away stay at 700
      } else {
        // Normal mode: starts at 900 (hovered), decreases to 400 (furthest)
        weight = 400; // Base weight
        if (distanceFromClosest === 0) {
          weight = 900; // Hovered character
        } else if (distanceFromClosest === 1) {
          weight = 800; // Neighboring characters
        } else if (distanceFromClosest === 2) {
          weight = 700;
        } else if (distanceFromClosest === 3) {
          weight = 600;
        } else if (distanceFromClosest === 4) {
          weight = 500;
        }
        // Characters further away stay at 400
      }
      
      charRef.style.fontWeight = weight.toString();
      charRef.style.transition = 'font-weight 0.15s ease-out';
    });
  }, [pointerPosition, inverse]);

  return (
    <div
      ref={containerRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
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
