// Loaded only when a code block approaches the viewport. Grammars load on demand.
import { createHighlighterCore } from 'shiki/core';
import { createJavaScriptRegexEngine } from 'shiki/engine/javascript';

const grammars = {
  typescript: () => import('shiki/langs/typescript.mjs'), tsx: () => import('shiki/langs/tsx.mjs'),
  javascript: () => import('shiki/langs/javascript.mjs'), jsx: () => import('shiki/langs/jsx.mjs'),
  json: () => import('shiki/langs/json.mjs'), html: () => import('shiki/langs/html.mjs'),
  css: () => import('shiki/langs/css.mjs'), bash: () => import('shiki/langs/shellscript.mjs'),
  python: () => import('shiki/langs/python.mjs'), java: () => import('shiki/langs/java.mjs'),
  kotlin: () => import('shiki/langs/kotlin.mjs'), sql: () => import('shiki/langs/sql.mjs'),
  yaml: () => import('shiki/langs/yaml.mjs'), markdown: () => import('shiki/langs/markdown.mjs'),
  diff: () => import('shiki/langs/diff.mjs'),
};
let highlighter: ReturnType<typeof createHighlighterCore> | undefined;
export type HighlightedCode = { text: string; light?: string; dark?: string }[][];
export async function highlightCode(code: string, language: string): Promise<HighlightedCode> {
  highlighter ??= createHighlighterCore({
    engine: createJavaScriptRegexEngine({ forgiving: true }), langs: [],
    themes: [import('shiki/themes/github-light.mjs'), import('shiki/themes/github-dark.mjs')],
  });
  const engine = await highlighter;
  const load = grammars[language as keyof typeof grammars];
  if (!load) return code.split(/\r?\n/).map(text => [{ text }]);
  const grammar = await load();
  await engine.loadLanguage(grammar.default);
  return engine.codeToTokensWithThemes(code, { lang: language === 'bash' ? 'shellscript' : language, themes: { light: 'github-light', dark: 'github-dark' } })
    .map(line => line.map(token => ({ text: token.content, light: token.variants.light.color, dark: token.variants.dark.color })));
}
