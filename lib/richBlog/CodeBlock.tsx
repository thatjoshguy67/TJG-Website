'use client';

import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { whenNearViewport } from './nearViewport';
import { Button } from './shadcn/button';
import { Badge } from './shadcn/badge';
import { CardAction, CardHeader, CardTitle } from './shadcn/card';
import { Bracket, Copy, TextAlignLeft } from '@thatjoshguy/oneui-icons';
import { codeLanguage, highlightedLineNumbers } from './code';
import type { CodeBlock as Block } from './types';
import type { HighlightedCode } from './highlightCode';

export function CodeBlock({ block }: { block: Block }) {
  const code = block.code || '', language = codeLanguage(block);
  const root = useRef<HTMLDivElement>(null);
  const [highlighted, setHighlighted] = useState<{ code: string; language: string; lines: HighlightedCode } | null>(null);
  const [wrap, setWrap] = useState(false);
  const [canWrap, setCanWrap] = useState(false);
  const pre = useRef<HTMLPreElement>(null);
  useEffect(() => {
    const scroll = pre.current;
    const source = scroll?.querySelector('code');
    if (!scroll || !source) return;
    const measure = () => {
      // Wrapped code has no horizontal overflow. Check for a second visual
      // line so the toggle stays available until the source fits again.
      const lineHeight = parseFloat(getComputedStyle(source).lineHeight);
      const needed = wrap
        ? Array.from(source.querySelectorAll<HTMLElement>('.rich-blog-code-content')).some(line => line.offsetHeight > lineHeight * 1.5)
        : scroll.scrollWidth > scroll.clientWidth;
      setCanWrap(needed);
    };
    const observer = new ResizeObserver(measure);
    observer.observe(scroll);
    observer.observe(source);
    return () => observer.disconnect();
  }, [wrap, code, block.showLineNumbers, highlighted]);
  const [copyStatus, setCopyStatus] = useState('');
  const copyTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => {
    if (language === 'text' || !code || !root.current) return;
    let cancelled = false;
    const load = () => { void import('./highlightCode').then(module => module.highlightCode(code, language)).then(lines => {
      if (!cancelled) setHighlighted({ code, language, lines });
    }).catch(() => { /* Keep escaped, readable code if highlighting is unavailable. */ }); };
    const cancel = whenNearViewport(root.current, load);
    return () => { cancelled = true; cancel(); };
  }, [code, language]);
  useEffect(() => () => { if (copyTimer.current) clearTimeout(copyTimer.current); }, []);
  const lines = highlighted?.code === code && highlighted.language === language ? highlighted.lines : code.split(/\r?\n/).map(text => [{ text }]);
  let highlights = new Set<number>();
  try { highlights = highlightedLineNumbers(block.highlightLines || '', lines.length); } catch { /* Validation appears in the editor. */ }
  async function copy() {
    try { await navigator.clipboard.writeText(code); setCopyStatus('Copied'); }
    catch { setCopyStatus('Select the code to copy it.'); }
    if (copyTimer.current) clearTimeout(copyTimer.current);
    copyTimer.current = setTimeout(() => setCopyStatus(''), 3000);
  }
  return <div ref={root} className="rich-blog-code" data-wrap={wrap} data-highlighted={highlighted?.code === code ? 'true' : 'false'}>
    <CardHeader className="rb:gap-0 rb:px-4 rb:py-2 rich-blog-code-header"><CardTitle className="rb:text-sm rich-blog-code-filename"><Bracket size={18} color="currentColor" aria-hidden="true" /><span title={block.filename || language}>{block.filename || language}</span></CardTitle><CardAction className="rich-blog-code-actions"><Badge variant="secondary">{language}</Badge>{canWrap && <Button type="button" variant="ghost" size="sm" onClick={() => setWrap(value => !value)} aria-label="Wrap lines" aria-pressed={wrap}><TextAlignLeft size={18} color="currentColor" aria-hidden="true" />Wrap</Button>}<Button type="button" variant="ghost" size="sm" onClick={copy} aria-label="Copy code"><Copy size={18} color="currentColor" aria-hidden="true" />Copy</Button></CardAction></CardHeader>
    <pre ref={pre} className="rich-blog-code-scroll" tabIndex={0} role="region" aria-label={block.filename || block.title || `${language} code`}><code>{lines.map((line, index) => <span key={index} className={`rich-blog-code-line${highlights.has(index + 1) ? ' is-highlighted' : ''}`}>
      {block.showLineNumbers !== false && <span className="rich-blog-code-number" aria-hidden="true">{index + 1}</span>}<span className="rich-blog-code-content">{line.length ? line.map((token, tokenIndex) => <span key={tokenIndex} className="rich-blog-code-token" style={{ '--code-light': 'light' in token ? token.light : undefined, '--code-dark': 'dark' in token ? token.dark : undefined } as CSSProperties}>{token.text}</span>) : '\u200b'}</span>{index < lines.length - 1 ? '\n' : ''}
    </span>)}</code></pre>
    <span className="rich-blog-copy-status" role="status">{copyStatus}</span>
  </div>;
}
