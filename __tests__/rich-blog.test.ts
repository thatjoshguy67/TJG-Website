import { similarBackground } from '../lib/richBlog/interactiveAppearance';
import { hintError } from '../lib/richBlog/hintData';
import { parseChartData, chartDataError, chartLineAxis, chartSummaries } from '../lib/richBlog/chartData';
import { buildInteractiveDocument, INTERACTIVE_CSP } from '../lib/richBlog/interactiveDocument';
import { richImageSource } from '../lib/richBlog/images';
import { validateRichBlogBlock } from '../lib/richBlog/validation';
import { portableTextToPlainText } from '../lib/portableText';
import { highlightedLineNumbers } from '../lib/richBlog/code';

describe('rich blog content contracts', () => {
  it('parses quoted CSV without changing missing observations to zero', () => {
    expect(parseChartData('\uFEFFMonth,"Views, total",Replies\r\n"Jan ""launch""",120,\r\nFeb,-20,3.5')).toEqual({
      series: ['Views, total', 'Replies'], rows: [
        { label: 'Jan "launch"', values: [120, null] }, { label: 'Feb', values: [-20, 3.5] },
      ],
    });
  });
  it.each(['Month,A\nJan,nope', 'Month,A,A\nJan,1,2', 'Month,A\nJan,1,2', 'Month,A\nJan,Infinity', 'Month,A\nJan,1e99', 'Month,A\n"Jan,2', 'Month,A\nJan,', 'Month,A\n,2'])('rejects ambiguous chart data: %s', value => {
    expect(() => parseChartData(value)).toThrow();
  });
  it('requires numeric scatter positions and bounds the dataset', () => {
    expect(chartDataError('Month,Value\nJan,2', 'scatter')).toMatch(/numeric/);
    expect(chartDataError('X,Y\n1,2\n2,3', 'scatter')).toBeNull();
    expect(chartDataError(`X,Y\n${Array.from({ length: 501 }, (_, index) => `${index},1`).join('\n')}`)).toMatch(/500/);
  });
  it('keeps author code inside the isolated document and constrains resource access', () => {
    const html = buildInteractiveDocument({ _type: 'interactiveHtml', html: '<p>Demo</p>', css: 'p{color:var(--primary)}', javascript: 'const text="</script><script>test</script>";' }, true);
    expect(html.indexOf('Content-Security-Policy')).toBeLessThan(html.indexOf('<p>Demo</p>'));
    expect(html).toContain('data-theme="dark"');
    expect(html).toContain('<\\/script>');
    expect(INTERACTIVE_CSP).toContain("connect-src 'none'");
    expect(INTERACTIVE_CSP).toContain("frame-src 'none'");
  });
  it('validates code and accessible fallbacks at the write boundary', () => {
    expect(validateRichBlogBlock({ _type: 'futureBlock' })).toBeNull();
    expect(validateRichBlogBlock({ _type: 'interactiveHtml' })).toMatch(/title/);
    expect(validateRichBlogBlock({ _type: 'interactiveHtml', title: 'Demo', html: '<p>Hi</p>', fallbackText: 'Explanation', height: 480 } as Parameters<typeof validateRichBlogBlock>[0])).toBeNull();
  });
  it('resolves image dimensions and crop while rejecting malformed references', () => {
    const config = { projectId: 'test123', dataset: 'production' };
    const image = richImageSource({ asset: { _ref: 'image-abc123-1000x800-png' }, crop: { left: .1, right: .1, top: 0, bottom: 0 } }, config);
    expect(image).toMatchObject({ width: 800, height: 800 });
    expect(image?.url).toContain('rect=100%2C0%2C800%2C800');
    expect(richImageSource({ asset: { _ref: 'javascript:alert(1)' } }, config)).toBeNull();
  });
  it('indexes explanations instead of executable code', () => {
    const text = portableTextToPlainText([
      { _type: 'chart', title: 'Views', caption: 'Growth over time', xLabel: 'Month', source: 'Analytics' },
      { _type: 'interactiveHtml', title: 'Cache demo', fallbackText: 'Requests go through a cache', javascript: 'secretImplementation()' },
    ]);
    expect(text).toContain('Growth over time'); expect(text).toContain('Requests go through a cache'); expect(text).not.toContain('secretImplementation');
  });
  it('validates code size, languages and highlighted line ranges', () => {
    expect([...highlightedLineNumbers('1,3-5', 5)]).toEqual([1, 3, 4, 5]);
    expect(() => highlightedLineNumbers('1-99999', 5)).toThrow();
    expect(() => highlightedLineNumbers('0', 5)).toThrow();
    expect(validateRichBlogBlock({ _type: 'codeBlock', code: 'const value = 1;', language: 'typescript', highlightLines: '1' } as Parameters<typeof validateRichBlogBlock>[0])).toBeNull();
    expect(validateRichBlogBlock({ _type: 'codeBlock', code: 'const value = 1;', highlightLines: '2' } as Parameters<typeof validateRichBlogBlock>[0])).toMatch(/between 1 and 1/);
  });
});

it('summarises only observed chart values and distinguishes totals, means and latest readings', () => {
  const data = parseChartData('Day,A,B,Empty\n1,0,10,\n2,,20,\n3,6,,');
  expect(chartSummaries(data)).toEqual([6, 30, null]);
  expect(chartSummaries(data, 'mean')).toEqual([3, 15, null]);
  expect(chartSummaries(data, 'latest')).toEqual([6, 20, null]);
});

it('requires readable hint information and bounds optional metadata', () => {
  expect(hintError({ _type: 'hint', text: 'A useful explanation.' })).toBeNull();
  expect(hintError({ _type: 'hint', text: '  ' })).toMatch(/information/);
  expect(hintError({ _type: 'hint', text: 'Text', title: 'x'.repeat(201) })).toMatch(/title/);
});

it('outlines subtle frame backgrounds while leaving distinct backgrounds unframed', () => {
  expect(similarBackground([0, 0, 0], [0, 0, 0])).toBe(true);
  expect(similarBackground([255, 255, 255], [248, 248, 250])).toBe(true);
  expect(similarBackground([0, 0, 0], [255, 255, 255])).toBe(false);
  expect(similarBackground([255, 255, 255], [0, 60, 128])).toBe(false);
});


test('line axes preserve category labels and validate explicit dates and numbers', () => {
  const dates = 'Day,Value\n2026-01-01,10\n2026-01-02,20\n2026-01-10,30';
  const axis = chartLineAxis(parseChartData(dates));
  expect(axis?.type).toBe('time');
  expect(axis!.coordinates[2] - axis!.coordinates[1]).toBe(8 * (axis!.coordinates[1] - axis!.coordinates[0]));
  expect(chartLineAxis(parseChartData(dates), 'category')).toBeNull();
  expect(chartDataError('Day,Value\n2026-02-30,1', 'line', 'time')).toMatch(/valid YYYY-MM-DD/);
  expect(chartDataError('X,Value\n1,3\n1,4', 'line', 'linear')).toMatch(/strictly increasing/);
  expect(chartLineAxis(parseChartData('X,Value\n1,2\n1e2,3'), 'linear')?.coordinates).toEqual([1, 100]);
  expect(chartDataError('Day,Value\nJan,10', 'bar', 'time')).toBeNull();
});
