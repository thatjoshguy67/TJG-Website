import type { ArticleBlock } from './article';

// A citation can cover several spans when emphasis changes in the selection.
export function collectNotes(blocks: ArticleBlock[]) {
  const notes: string[] = [];
  const references = new Map<object, number[]>();
  for (const block of blocks) {
    const definitions = new Map(
      block.markDefs?.filter((d) => d._type === 'footnote' && d.text?.trim()).map((d) => [d._key, d.text!]),
    );
    if (!definitions.size) continue;
    const ends = new Map<string, object>();
    for (const span of block.children || []) {
      for (const key of span.marks || []) if (definitions.has(key)) ends.set(key, span);
    }
    for (const [key, span] of ends) {
      const n = notes.push(definitions.get(key)!);
      references.set(span, [...(references.get(span) || []), n]);
    }
  }
  return { notes, references };
}
