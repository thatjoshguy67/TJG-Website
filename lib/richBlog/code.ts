export const CODE_LANGUAGES = ['auto', 'text', 'typescript', 'tsx', 'javascript', 'jsx', 'json', 'html', 'css', 'bash', 'python', 'java', 'kotlin', 'sql', 'yaml', 'markdown', 'diff'] as const;

type Language = typeof CODE_LANGUAGES[number];
const extensions = new Map<string, Language>([
  ['ts','typescript'], ['mts','typescript'], ['cts','typescript'], ['tsx','tsx'],
  ['js','javascript'], ['mjs','javascript'], ['cjs','javascript'], ['jsx','jsx'],
  ['json','json'], ['html','html'], ['htm','html'], ['css','css'], ['sh','bash'], ['bash','bash'],
  ['py','python'], ['java','java'], ['kt','kotlin'], ['kts','kotlin'], ['sql','sql'],
  ['yaml','yaml'], ['yml','yaml'], ['md','markdown'], ['diff','diff'], ['patch','diff'], ['txt','text'],
]);

// Keep detection cheap in both editors and never load a grammar just to guess.
export function codeLanguage({language, filename, code}: {language?:string; filename?:string; code?:string}): string {
  if (language && language !== 'auto') return language;
  const ext = filename?.trim().toLowerCase().match(/\.([a-z]+)$/)?.[1];
  const known = ext && extensions.get(ext);
  if (known) return known;

  const sample = (code || '').slice(0, 8192).trim();
  if (/^(?:diff --git |@@ -|--- .+\n\+\+\+ )/m.test(sample)) return 'diff';
  if (/^(?:#!.*\bpython\d*|(?:async )?def \w+\(|from [\w.]+ import |print\(|if __name__\s*==)/m.test(sample)) return 'python';
  if (/^(?:#!.*\b(?:ba|z)?sh\b|\$ |(?:echo|sudo|npm|pnpm|yarn|git|curl|export \w+=) )/m.test(sample)) return 'bash';
  if (/^[{\[]/.test(sample)) {
    try { JSON.parse(sample); return 'json'; } catch { /* A truncated JSON sample may still have keys. */ }
    if (/^\{\s*"[^"\n]+"\s*:/.test(sample)) return 'json';
  }
  if (/^(?:select\b[\s\S]*?\bfrom\b|insert into |update \S+ set |delete from |create table |with \w+ as \()/i.test(sample)) return 'sql';
  if (/\b(?:fun \w+\(|val \w+\s*[:=]|data class \w+|println\()/.test(sample)) return 'kotlin';
  if (/\b(?:public (?:static |final )*(?:class|void|interface) |System\.out\.|import java\.)/.test(sample)) return 'java';
  if (/^(?:#{1,6} |\x60{3}|\[[^\]]+\]\(https?:)/m.test(sample)) return 'markdown';
  if (/^(?:@(?:media|import|font-face)\b|[^{}\n]+\{\s*[\w-]+\s*:\s*[^{};]+;)/m.test(sample)) return 'css';
  const typed = /\b(?:interface \w+|type \w+\s*=|(?:let|const|var) \w+\s*:|[\w)]\s*:\s*(?:string|number|boolean|void|unknown|[A-Z]\w*)\b)/.test(sample);
  const script = /\b(?:(?:const|let|var) \w+\s*=|function\s*\w*\(|console\.|import\b.*\bfrom\b|export default |document\.)|=>/.test(sample);
  if (/^<!doctype html/i.test(sample)) return 'html';
  if (/<[a-zA-Z][\w.-]*(?:\s|\/?>)/.test(sample)) {
    if (typed || script || /^<[A-Z]\w*[\s/>]/.test(sample)) return typed ? 'tsx' : 'jsx';
    if (sample.startsWith('<')) return 'html';
  }
  if (/^(?:---\s*\n)?[\w.-]+:\s+/m.test(sample) && !script) return 'yaml';
  return typed ? 'typescript' : script ? 'javascript' : 'text';
}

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
