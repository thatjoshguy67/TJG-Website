/** Shared by the reader, Studio and Admin. Count prose, not source code or datasets. */
export type ArticleBlock = {
  _type: string; _key?: string; style?: string; alignment?: string; listItem?: string; level?: number;
  images?: ArticleBlock[];
  pattern?: {_ref?:string};
  children?: {text?: string; marks?: string[]}[];
  markDefs?: { _key: string; _type: string; href?: string; title?: string; text?: string; footer?: string }[];
  code?: string; data?: string; before?: {asset?: {_ref?:string}}; after?: {asset?: {_ref?:string}};
  text?: string; title?: string; caption?: string; html?: string; label?: string; href?: string; embedKey?: string;
  fallbackText?: string; items?: {title?: string; text?: string}[]; asset?: {_ref?: string}; crop?: import("./types").RichImage["crop"]; alt?: string;
};
export type Article = { title?: string; body?: ArticleBlock[]; legacyHtml?: string; contentSource?: string };
export function htmlProse(html = '') {
  return html.replace(/<!--[\s\S]*?-->/g, ' ').replace(/<(script|style|pre|table|template)\b[^>]*>[\s\S]*?<\/\1\s*>/gi, ' ')
    .replace(/<\/?(?:span|a|strong|b|i|u|em|s|code|mark)\b[^>]*>/gi, '')
    .replace(/<[^>]*>|&(?:nbsp|#160|#xA0);/gi, ' ').replace(/&(?:#\d+|\w+);/g, '’');
}
export function usesHtml(post: Article) {
  return post.contentSource ? post.contentSource === 'legacyHtml' : Boolean(post.legacyHtml);
}
export function articleWords(post: Article) {
  const prose = usesHtml(post) ? htmlProse(post.legacyHtml) : post.body?.map(b => {
    if (b._type === 'block') return b.children?.map(span => span.text).join('');
    if (b._type === 'legacyHtml') return htmlProse(b.html);
    return [b.title, b.caption, b.label, b.text, b.fallbackText, ...(b.items || []).flatMap(i => [i.title, i.text])].join(' ');
  }).join(' ');
  return prose?.match(/[\p{L}\p{N}]+(?:['’.-][\p{L}\p{N}]+)*/gu)?.length || 0;
}
export function hasArticleBody(post: Article) {
  const hasHtml = (html = '') => Boolean(htmlProse(html).trim() || /<(img|video|audio|iframe|table|pre|svg)\b/i.test(html));
  if (usesHtml(post)) return hasHtml(post.legacyHtml);
  return Boolean(post.body?.some(b => {
    switch (b._type) {
      case 'block': return b.children?.some(s => s.text?.trim());
      case 'gallery': return b.images?.some(image => image.asset?._ref);
      case 'patternBlock': return b.pattern?._ref;
      case 'image': return b.asset?._ref;
      case 'legacyHtml': return hasHtml(b.html);
      case 'callout': return b.text?.trim();
      case 'embed': return b.embedKey?.trim();
      case 'blogButton': return b.href?.trim() && b.label?.trim();
      case 'imageComparison': return b.before?.asset?._ref && b.after?.asset?._ref;
      case 'accordion': return b.items?.some(item => item.text?.trim());
      case 'codeBlock': return b.code?.trim();
      case 'dataTable': case 'chart': return b.data?.trim();
      case 'interactiveHtml': return b.html?.trim();
      default: return false;
    }
  }));
}
export const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/i;
export const blockNames: Record<string, string> = {
  gallery: 'Gallery', imageComparison: 'Image comparison', chart: 'Chart', dataTable: 'Table',
  codeBlock: 'Code block', interactiveHtml: 'Interactive HTML', accordion: 'Expandable sections',
  callout: 'Callout', image: 'Image', embed: 'Reusable embed', blogButton: 'Button', legacyHtml: 'HTML snippet', patternBlock: 'Synced pattern',
};

// Only search the active body. Previously converted HTML can remain as a backup.
export function articleSearch(term: string) {
  const fields = ['pt::text(body)', 'body[_type=="dataTable"].data',
    ...['images[].caption','images[].alt','markDefs[].text','title','text','caption','html','label','alt','items[].title','items[].text'].map(field => 'body[].' + field)];
  const text = fields.map(field => field + ' match $' + term).join(' || ');
  return 'select(contentSource == "legacyHtml" || (!defined(contentSource) && defined(legacyHtml) && legacyHtml != "") => legacyHtml match $' + term + ', (' + text + '))';
}
