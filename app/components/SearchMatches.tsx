/** Preserve the original text and case. Treat search terms as literal text. */
export function searchMatches(text: string, query?: string) {
  if (!query?.trim()) return text;
  const terms = [...new Set(query.trim().split(/\s+/))].sort((a, b) => b.length - a.length);
  const pattern = terms.map(term => term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|');
  return text.split(new RegExp(`(${pattern})`, 'iu')).map((part, index) =>
    index % 2 ? <mark className="flex-search-match" key={index}>{part}</mark> : part);
}
