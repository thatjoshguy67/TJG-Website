/** Canonical rich-blog contract. Synced to the independently deployed editors. */
export type RichImage = {
  _type?: 'image';
  asset?: { _type?: 'reference'; _ref?: string };
  alt?: string;
  crop?: { top: number; bottom: number; left: number; right: number };
  hotspot?: { x: number; y: number; width: number; height: number };
};
type Base = { _key?: string; title?: string; caption?: string };
export type ImageComparisonBlock = Base & {
  _type: 'imageComparison'; before?: RichImage; after?: RichImage;
  beforeLabel?: string; afterLabel?: string;
  orientation?: 'horizontal' | 'vertical'; initialPosition?: number;
};
export type ChartKind = 'line' | 'bar' | 'stackedBar' | 'scatter';
export type ChartLegendMode = 'auto' | 'show' | 'hide';
export type ChartXScale = 'auto' | 'category' | 'time' | 'linear';
export type ChartBlock = Base & {
  _type: 'chart'; chartType?: ChartKind; data?: string; summary?: 'total' | 'mean' | 'latest';
  legendMode?: ChartLegendMode; xScale?: ChartXScale;
  xLabel?: string; yLabel?: string; unit?: string; source?: string; sourceUrl?: string;
};
export type InteractiveHtmlBlock = Base & {
  _type: 'interactiveHtml'; html?: string; css?: string; javascript?: string;
  height?: number; fallbackText?: string; fallbackImage?: RichImage;
};
export type CodeBlock = Base & {
  _type: 'codeBlock'; code?: string; language?: string; filename?: string;
  showLineNumbers?: boolean; highlightLines?: string;
};
export type AccordionItem = { _type?: 'accordionItem'; _key: string; title: string; text: string; initiallyOpen?: boolean };
export type AccordionBlock = Base & { _type: 'accordion'; items?: AccordionItem[]; multipleOpen?: boolean };
export type DataTableBlock = Base & { _type: 'dataTable'; data?: string; firstColumnHeader?: boolean };
export type RichBlogBlock = ImageComparisonBlock | ChartBlock | InteractiveHtmlBlock | CodeBlock | AccordionBlock | DataTableBlock;
export type ImageConfig = { projectId: string; dataset: string };
export const RICH_BLOCK_TYPES = ['imageComparison', 'chart', 'interactiveHtml', 'codeBlock', 'accordion', 'dataTable'] as const;
export function isRichBlogBlock(block: { _type: string }): block is RichBlogBlock {
  return (RICH_BLOCK_TYPES as readonly string[]).includes(block._type);
}
