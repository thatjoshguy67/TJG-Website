export const CODE_LANGUAGES = ['text', 'typescript', 'tsx', 'javascript', 'jsx', 'json', 'html', 'css', 'bash', 'python', 'java', 'kotlin', 'sql', 'yaml', 'markdown', 'diff'] as const;
export function highlightedLineNumbers(value: string, lineCount: number): Set<number> {
  const result = new Set<number>();
  if (!value.trim()) return result;
  for (const part of value.split(',')) {
    const match = part.trim().match(/^(\d+)(?:-(\d+))?$/);
    if (!match) throw new Error('Use line numbers or ranges, for example 1,3-5.');
    const start = Number(match[1]), end = Number(match[2] || match[1]);
    if (start < 1 || end < start || end > lineCount) throw new Error(`Highlight lines must be between 1 and ${lineCount}.`);
    for (let line = start; line <= end; line++) result.add(line);
  }
  return result;
}
