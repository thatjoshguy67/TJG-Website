'use client';

import AnimatedText from '../components/AnimatedText';
import { useFlexEffects } from '../components/ThemeProvider';

/** Keep the server's number formatting and the metadata chip's existing weight. */
export function InlineWordCount({ value }: { value: string }) {
  const flexEffects = useFlexEffects();
  if (!flexEffects) return value;
  return <span className="flex-word-count">{Array.from(value, (char, index) => (
    <span key={index} style={{ animationDelay: `${index * 65}ms` }}>{char}</span>
  ))}</span>;
}

interface WordCounterProps {
  count: number;
}

export default function WordCounter({ count }: WordCounterProps) {
  const formatted = count.toLocaleString();
  return (
    <div className="list word-counter" style={{ cursor: 'default', flexDirection: 'column', alignItems: 'center', gap: '4px' }}>
      <AnimatedText inverse waveOnEnter text={formatted} style={{ fontSize: '24px', lineHeight: 1.2 }} />
      <span style={{ fontSize: '0.9em', opacity: 0.8 }}>words</span>
    </div>
  );
}
