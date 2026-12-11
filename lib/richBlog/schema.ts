import { defineArrayMember, defineField } from 'sanity';
import { chartDataError } from './chartData';
import { ChartDataInput, TableDataInput, CodeTextInput, RichBlockPreview } from './StudioPreview';
import type { RichBlogBlock } from './types';
import { CODE_LANGUAGES } from './code';
import { validateRichBlogBlock } from './validation';

const title = () => defineField({ name: 'title', type: 'string', validation: rule => rule.required().max(200) });
const caption = () => defineField({ name: 'caption', type: 'text', rows: 2, validation: rule => rule.max(2000) });
const image = (name: string, required = false) => defineField({ name, type: 'image', options: { hotspot: true },
  fields: [defineField({ name: 'alt', title: 'Alternative text', type: 'string', validation: rule => rule.required() })],
  validation: rule => required ? rule.required().assetRequired() : rule.assetRequired(),
});

export const richBlogBlocks = [
  defineArrayMember({ name: 'accordion', type: 'object', title: 'Expandable sections (SESL)',
    initialValue: { multipleOpen: false }, fields: [
      defineField({ name: 'title', type: 'string', validation: rule => rule.max(200) }),
      defineField({ name: 'multipleOpen', title: 'Allow several sections open', type: 'boolean', initialValue: false }),
      defineField({ name: 'items', title: 'Sections', type: 'array', validation: rule => rule.required().min(1).max(30), of: [defineArrayMember({ type: 'object', name: 'accordionItem', fields: [
        defineField({ name: 'title', title: 'Heading', type: 'string', validation: rule => rule.required().max(200) }),
        defineField({ name: 'text', title: 'Content', type: 'text', rows: 6, validation: rule => rule.required().max(20000) }),
        defineField({ name: 'initiallyOpen', type: 'boolean', initialValue: false }),
      ], preview: { select: { title: 'title', subtitle: 'text' } } })] }), caption(),
    ], validation: rule => rule.custom(value => validateRichBlogBlock({ ...value as object, _type: 'accordion' }) || true),
    components: { preview: RichBlockPreview },
    preview: { select: { title: 'title', items: 'items', multipleOpen: 'multipleOpen', caption: 'caption' }, prepare: value => ({ title: value.title || 'Expandable sections', subtitle: 'SESL list rows', richBlock: { ...value, _type: 'accordion' } }) },
  }),
  defineArrayMember({ name: 'dataTable', type: 'object', title: 'Table', initialValue: { firstColumnHeader: true }, fields: [
    defineField({ name: 'title', type: 'string', validation: rule => rule.max(200) }),
    defineField({ name: 'data', title: 'Data (CSV)', type: 'text', rows: 10, components: { input: TableDataInput }, validation: rule => rule.required().max(200000) }),
    defineField({ name: 'firstColumnHeader', title: 'Use first column as row headings', type: 'boolean', initialValue: true }), caption(),
  ], validation: rule => rule.custom(value => validateRichBlogBlock({ ...value as object, _type: 'dataTable' }) || true), components: { preview: RichBlockPreview },
    preview: { select: { title: 'title', data: 'data', firstColumnHeader: 'firstColumnHeader', caption: 'caption' }, prepare: value => ({ title: value.title || 'Table', subtitle: 'shadcn table', richBlock: { ...value, _type: 'dataTable' } }) },
  }),
  defineArrayMember({ name: 'codeBlock', type: 'object', title: 'Code block',
    initialValue: { language: 'text', showLineNumbers: true }, fields: [
      defineField({ name: 'title', type: 'string', validation: rule => rule.max(200) }),
      defineField({ name: 'filename', type: 'string', validation: rule => rule.max(200) }),
      defineField({ name: 'language', type: 'string', options: { list: [...CODE_LANGUAGES] }, initialValue: 'text', validation: rule => rule.required() }),
      defineField({ name: 'code', type: 'text', rows: 18, components: { input: CodeTextInput }, validation: rule => rule.required().max(50000) }),
      defineField({ name: 'showLineNumbers', type: 'boolean', initialValue: true }),
      defineField({ name: 'highlightLines', type: 'string', description: 'Line numbers or ranges, for example 1,3-5.' }), caption(),
    ], validation: rule => rule.custom(value => validateRichBlogBlock({ ...value as object, _type: 'codeBlock' }) || true),
    components: { preview: RichBlockPreview },
    preview: { select: { title: 'title', filename: 'filename', language: 'language', code: 'code', showLineNumbers: 'showLineNumbers', highlightLines: 'highlightLines', caption: 'caption' },
      prepare: value => ({ title: value.filename || value.title || 'Code block', subtitle: value.language || 'text', richBlock: { ...value, _type: 'codeBlock' } }) },
  }),
  defineArrayMember({ name: 'imageComparison', type: 'object', title: 'Image comparison',
    initialValue: { beforeLabel: 'Before', afterLabel: 'After', orientation: 'horizontal', initialPosition: 50 },
    fields: [title(), image('before', true), image('after', true),
      defineField({ name: 'beforeLabel', type: 'string', initialValue: 'Before' }),
      defineField({ name: 'afterLabel', type: 'string', initialValue: 'After' }),
      defineField({ name: 'orientation', type: 'string', options: { list: ['horizontal', 'vertical'] }, initialValue: 'horizontal', validation: rule => rule.required().custom(value => ['horizontal', 'vertical'].includes(value || '') || 'Choose an orientation.') }),
      defineField({ name: 'initialPosition', title: 'Initial position (%)', type: 'number', initialValue: 50, validation: rule => rule.required().min(0).max(100) }), caption()],
    components: { preview: RichBlockPreview },
    preview: { select: { title: 'title', before: 'before', after: 'after', beforeLabel: 'beforeLabel', afterLabel: 'afterLabel', orientation: 'orientation', initialPosition: 'initialPosition', caption: 'caption' },
      prepare: value => ({ title: value.title || 'Image comparison', subtitle: 'Image comparison', richBlock: { ...value, _type: 'imageComparison' } }) },
  }),
  defineArrayMember({ name: 'chart', type: 'object', title: 'Chart',
    initialValue: { chartType: 'line', data: 'Month,Views\nJan,120\nFeb,180\nMar,250' },
    fields: [title(), defineField({ name: 'chartType', type: 'string', initialValue: 'line', options: { list: [
      { title: 'Line', value: 'line' }, { title: 'Bar', value: 'bar' }, { title: 'Stacked bar', value: 'stackedBar' }, { title: 'Scatter', value: 'scatter' },
    ] }, validation: rule => rule.required().custom(value => ['line', 'bar', 'stackedBar', 'scatter'].includes(value || '') || 'Choose a chart type.') }),
    defineField({ name: 'data', title: 'Data (CSV)', type: 'text', rows: 10, components: { input: ChartDataInput },
      description: 'First row: category or x-axis label, then series names. Remaining rows: label followed by numeric values. Leave missing observations blank. Up to 500 rows and 8 series.',
      validation: rule => rule.required().max(200000).custom((value, context) => chartDataError(value || '', (context.parent as { chartType?: string })?.chartType) || true) }),
    defineField({ name: 'xLabel', title: 'X-axis label', type: 'string' }), defineField({ name: 'yLabel', title: 'Y-axis label', type: 'string' }),
    defineField({ name: 'unit', type: 'string' }), defineField({ name: 'source', type: 'string' }),
    defineField({ name: 'sourceUrl', title: 'Source URL', type: 'url', validation: rule => rule.uri({ scheme: ['https', 'http'] }) }), caption()],
    validation: rule => rule.custom(value => { const block = value as RichBlogBlock | undefined; return block?._type === 'chart' ? chartDataError(block.data || '', block.chartType) || true : true; }),
    components: { preview: RichBlockPreview },
    preview: { select: { title: 'title', chartType: 'chartType', data: 'data', xLabel: 'xLabel', yLabel: 'yLabel', unit: 'unit', source: 'source', sourceUrl: 'sourceUrl', caption: 'caption' },
      prepare: value => ({ title: value.title || 'Chart', subtitle: `${value.chartType || 'line'} chart`, richBlock: { ...value, _type: 'chart' } }) },
  }),
  defineArrayMember({ name: 'interactiveHtml', type: 'object', title: 'Interactive HTML',
    description: 'A self-contained HTML/CSS/JavaScript demo. Runs after the reader chooses Load interactive, isolated from the site. External scripts, fetch requests and nested frames are blocked. Use the supplied theme variables: --background, --foreground, --surface, --primary, --outline and --radius.',
    initialValue: { height: 480 }, fields: [title(),
      defineField({ name: 'html', title: 'HTML', type: 'text', rows: 12, components: { input: CodeTextInput }, validation: rule => rule.required().max(100000) }),
      defineField({ name: 'css', title: 'CSS', type: 'text', rows: 10, components: { input: CodeTextInput }, validation: rule => rule.max(100000) }),
      defineField({ name: 'javascript', title: 'JavaScript', type: 'text', rows: 12, components: { input: CodeTextInput }, validation: rule => rule.max(100000) }),
      defineField({ name: 'height', title: 'Frame height (px)', type: 'number', initialValue: 480, validation: rule => rule.required().integer().min(240).max(1200) }),
      defineField({ name: 'fallbackText', title: 'Text explanation / fallback', type: 'text', rows: 3, description: 'Shown before loading and when printing. Explain the visualisation without requiring interaction.', validation: rule => rule.required().max(5000) }),
      image('fallbackImage'), caption()],
    components: { preview: RichBlockPreview },
    preview: { select: { title: 'title', html: 'html', css: 'css', javascript: 'javascript', height: 'height', fallbackText: 'fallbackText', fallbackImage: 'fallbackImage', caption: 'caption' },
      prepare: value => ({ title: value.title || 'Interactive HTML', subtitle: 'Interactive visualisation', richBlock: { ...value, _type: 'interactiveHtml' } }) },
  }),
];
