import { chartDataError } from './chartData';
import { isRichBlogBlock } from './types';
import { CODE_LANGUAGES, highlightedLineNumbers } from './code';
import { tableDataError } from './tableData';

/** Shared by the composer and its write boundary; Studio validates the same fields. */
export function validateRichBlogBlock(block: { _type: string }): string | null {
  if (!isRichBlogBlock(block)) return null;
  if (block._type === 'accordion') {
    if (!Array.isArray(block.items) || !block.items.length || block.items.length > 30) return 'Add between 1 and 30 accordion sections.';
    const keys = new Set<string>();
    for (const item of block.items) {
      if (!item?._key || keys.has(item._key)) return 'Each accordion section needs a unique key.';
      keys.add(item._key);
      if (typeof item.title !== 'string' || !item.title.trim() || item.title.length > 200 || typeof item.text !== 'string' || !item.text.trim() || item.text.length > 20000) return 'Give each section a heading (up to 200 characters) and content (up to 20,000 characters).';
    }
    return null;
  }
  if (block._type === 'dataTable') return typeof block.data === 'string' ? tableDataError(block.data) : 'Add table data.';
  if (block._type === 'codeBlock') {
    if (typeof block.code !== 'string' || !block.code.trim() || block.code.length > 50000 || block.code.split(/\r?\n/).length > 2000) return 'Add code using at most 50,000 characters and 2,000 lines.';
    if (block.language && !(CODE_LANGUAGES as readonly string[]).includes(block.language)) return 'Choose a supported code language.';
    if (block.filename && (typeof block.filename !== 'string' || block.filename.length > 200)) return 'Keep the filename below 200 characters.';
    try { highlightedLineNumbers(block.highlightLines || '', block.code.split(/\r?\n/).length); }
    catch (error) { return error instanceof Error ? error.message : 'Check the highlighted lines.'; }
    return null;
  }
  if (typeof block.title !== 'string' || !block.title.trim() || block.title.length > 200) return 'Enter a title of up to 200 characters.';
  if (block.caption !== undefined && (typeof block.caption !== 'string' || block.caption.length > 2000)) return 'Use a caption of up to 2,000 characters.';
  if (block._type === 'imageComparison') {
    for (const image of [block.before, block.after]) {
      if (!/^image-[a-z0-9]+-\d+x\d+-(png|jpg|jpeg|webp|avif|gif|svg)$/i.test(image?.asset?._ref || '') || !image?.alt?.trim()) return 'Add both images and their alternative text.';
    }
    if (block.orientation && !['horizontal', 'vertical'].includes(block.orientation)) return 'Choose a comparison direction.';
    if (block.initialPosition !== undefined && (!Number.isFinite(block.initialPosition) || block.initialPosition < 0 || block.initialPosition > 100)) return 'Choose an initial position from 0 to 100.';
  } else if (block._type === 'chart') {
    if (block.summary && !['total', 'mean', 'latest'].includes(block.summary)) return 'Choose Total, Mean or Latest for the chart summary.';
    if (block.chartType && !['line', 'bar', 'stackedBar', 'scatter'].includes(block.chartType)) return 'Choose a chart type.';
    if (typeof block.data !== 'string') return 'Add CSV chart data.';
    if (block.legendMode && !['auto', 'show', 'hide'].includes(block.legendMode)) return 'Choose an automatic, shown or hidden chart legend.';
    if (block.xScale && !['auto', 'category', 'time', 'linear'].includes(block.xScale)) return 'Choose an automatic, category, date or numeric x-axis.';
    const error = chartDataError(block.data, block.chartType, block.xScale);
    if (error) return error;
    if (block.sourceUrl) {
      try { const url = new URL(block.sourceUrl); if (!['https:', 'http:'].includes(url.protocol) || url.username || url.password) return 'Use an HTTP or HTTPS source URL.'; }
      catch { return 'Use an HTTP or HTTPS source URL.'; }
    }
  } else {
    if (typeof block.html !== 'string' || !block.html.trim()) return 'Add HTML for the interactive.';
    for (const value of [block.html, block.css, block.javascript]) if (value !== undefined && (typeof value !== 'string' || value.length > 100000)) return 'Keep each code field below 100,000 characters.';
    if (typeof block.fallbackText !== 'string' || !block.fallbackText.trim() || block.fallbackText.length > 5000) return 'Add a text explanation of up to 5,000 characters.';
    if (block.height !== undefined && (!Number.isInteger(block.height) || block.height < 240 || block.height > 1200)) return 'Choose a frame height from 240 to 1200 pixels.';
    if (block.fallbackImage?.asset?._ref && !block.fallbackImage.alt?.trim()) return 'Add alternative text for the fallback image.';
  }
  return null;
}
