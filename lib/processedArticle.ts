import 'server-only';
import { processContentWithEmbeds } from './blogContentProcessing';

// Only memoize the pure transformation, after edition and visibility checks.
// Exact source keys prevent stale results on edits. Keep both input and output
// bounded and local to this server process so sanitizer changes never reuse
// results from an older deployment.
const articles = new Map<string, string>();
const maxCharacters = 2_000_000;
let characters = 0;

export function processedArticle(source: string): string {
  if (source.length < 8192) return processContentWithEmbeds(source);
  const cached = articles.get(source);
  if (cached !== undefined) {
    articles.delete(source);
    articles.set(source, cached);
    return cached;
  }

  const html = processContentWithEmbeds(source);
  const size = source.length + html.length;
  if (size > maxCharacters) return html;
  while (characters + size > maxCharacters) {
    const oldest = articles.entries().next().value;
    if (!oldest) break;
    articles.delete(oldest[0]);
    characters -= oldest[0].length + oldest[1].length;
  }
  articles.set(source, html);
  characters += size;
  return html;
}
