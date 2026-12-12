import { parseCsv } from './csv';
export type ChartData = { series: string[]; rows: { label: string; values: (number | null)[] }[] };
export const MAX_CHART_ROWS = 500;
export const MAX_CHART_SERIES = 8;

/** RFC-style quoted CSV, including escaped quotes and embedded newlines. */
export function parseChartData(csv: string): ChartData {
  if (csv.length > 200000) throw new Error('Chart data must be smaller than 200 KB.');
  const records = parseCsv(csv);
  const [header, ...body] = records;
  if (!header || header.length < 2 || !body.length) throw new Error('Add a header and at least one data row, for example: Month,Views');
  const series = header.slice(1);
  if (series.length > MAX_CHART_SERIES || body.length > MAX_CHART_ROWS) throw new Error(`Use at most ${MAX_CHART_SERIES} series and ${MAX_CHART_ROWS} rows.`);
  if (series.some(name => !name) || new Set(series).size !== series.length) throw new Error('Give each series a unique name.');
  const rows = body.map((fields, index) => {
    if (fields.length !== header.length) throw new Error(`Row ${index + 2} needs ${header.length} columns.`);
    if (!fields[0]) throw new Error(`Row ${index + 2} needs a label.`);
    const values = fields.slice(1).map(value => {
      if (value === '') return null; // Missing observations are never converted to zero.
      if (!/^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i.test(value) || !Number.isFinite(Number(value))) {
        throw new Error(`Row ${index + 2} contains a non-numeric value: ${value}`);
      }
      if (Math.abs(Number(value)) > 1e15) throw new Error(`Row ${index + 2} has a value outside the supported range (±10¹⁵).`);
      return Number(value);
    });
    return { label: fields[0], values };
  });
  if (!rows.some(row => row.values.some(value => value !== null))) throw new Error('Add at least one numeric value.');
  return { series, rows };
}

export function readChartData(csv: string, kind?: string) {
  try {
    const data = parseChartData(csv);
    if (kind === 'scatter' && data.rows.some(row => !row.label.trim() || !Number.isFinite(Number(row.label)) || Math.abs(Number(row.label)) > 1e15)) throw new Error('Scatter charts need numeric values within ±10¹⁵ in the first column.');
    return { data, error: null };
  } catch (error) {
    return { data: null, error: error instanceof Error ? error.message : 'Invalid chart data.' };
  }
}

export function chartDataError(csv: string, kind?: string): string | null {
  return readChartData(csv, kind).error;
}

/** Summaries ignore missing observations, including when finding the latest value. */
export function chartSummaries(data: ChartData, mode: 'total' | 'mean' | 'latest' = 'total'): (number | null)[] {
  return data.series.map((_, index) => {
    const values = data.rows.map(row => row.values[index]).filter((value): value is number => value !== null);
    if (!values.length) return null;
    if (mode === 'latest') return values[values.length - 1];
    const total = values.reduce((sum, value) => sum + value, 0);
    return mode === 'mean' ? total / values.length : total;
  });
}
