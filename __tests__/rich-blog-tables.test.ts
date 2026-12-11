import { parseTableData } from '../lib/richBlog/tableData';
import { encodeCsv, parseCsv } from '../lib/richBlog/csv';
import { normalizeBlogTables } from '../lib/normalizeBlogTables';
import { processContentWithEmbeds } from '../lib/blogContentProcessing';
import { validateRichBlogBlock } from '../lib/richBlog/validation';

it('keeps text, commas, multiline values and missing cells in ordinary tables', () => {
  const rows = [['Feature', 'Description'], ['Labels', 'One, two'], ['Text', 'First\nSecond'], ['Missing', '']];
  expect(parseCsv(encodeCsv(rows))).toEqual(rows);
  expect(parseTableData(encodeCsv(rows))).toEqual({ headers: rows[0], rows: rows.slice(1) });
  expect(() => parseTableData('A,B\nOnly one')).toThrow(/columns/);
});

it('styles existing HTML with the same shadcn slots and keeps captions, spans and links', () => {
  const html = '<figure class="wp-block-table alignwide"><table><caption>Results</caption><thead><tr><th scope="col" colspan="2">Metric</th></tr></thead><tbody><tr><th scope="row">Views</th><td rowspan="2"><a href="https://example.com">1,200</a></td></tr></tbody></table><figcaption>Source</figcaption></figure>';
  const result = normalizeBlogTables(html);
  expect(result).toContain('data-slot="table-container"');
  expect(result).toContain('rb:overflow-x-auto');
  expect(result).toContain('colspan="2"'); expect(result).toContain('rowspan="2"');
  expect(result).toContain('scope="row"'); expect(result).toContain('https://example.com');
  expect(result).toContain('Results'); expect(result).toContain('<figcaption>Source</figcaption>');
  expect(result).not.toContain('wp-block-table');
  expect(normalizeBlogTables(result)).toBe(result);
});

it('normalizes legacy tables after removing executable markup', () => {
  const html = processContentWithEmbeds('<table onclick="alert(1)"><tr><th>A</th><td><script>alert(1)</script><img src="javascript:alert(1)">Safe</td></tr></table>');
  expect(html).toContain('data-slot="table"'); expect(html).toContain('Safe');
  expect(html).not.toContain('onclick'); expect(html).not.toContain('<script'); expect(html).not.toContain('javascript:');
});

it('validates accordion keys and section content before writing', () => {
  const value = { _type: 'accordion', items: [{ _key: 'one', title: 'Details', text: 'Content' }] };
  expect(validateRichBlogBlock(value)).toBeNull();
  expect(validateRichBlogBlock({ ...value, items: [...value.items, ...value.items] } as typeof value)).toMatch(/unique/);
});
