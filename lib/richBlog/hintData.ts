export type HintDefinition = { _type: 'hint'; _key?: string; title?: string; text: string; footer?: string };
export function hintError(value: unknown): string | null {
  const hint = value as Partial<HintDefinition> | null;
  if (!hint || typeof hint.text !== 'string' || !hint.text.trim() || hint.text.length > 2000) return 'Enter hint information using up to 2,000 characters.';
  if (hint.title !== undefined && (typeof hint.title !== 'string' || hint.title.length > 200)) return 'Keep the hint title below 200 characters.';
  if (hint.footer !== undefined && (typeof hint.footer !== 'string' || hint.footer.length > 200)) return 'Keep the hint footer below 200 characters.';
  return null;
}
