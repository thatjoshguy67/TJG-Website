import { parseCsv } from './csv';
export function parseTableData(csv: string) {
  const [headers, ...rows] = parseCsv(csv);
  if (!headers?.length || !rows.length) throw new Error('Add a header row and at least one data row.');
  if (headers.length > 20 || rows.length > 500) throw new Error('Use at most 20 columns and 500 rows.');
  if (headers.some(header => !header)) throw new Error('Give each column a heading.');
  for (const [index, row] of rows.entries()) if (row.length !== headers.length) throw new Error(`Row ${index + 2} needs ${headers.length} columns.`);
  return { headers, rows };
}
export function tableDataError(csv: string): string | null {
  try { parseTableData(csv); return null; }
  catch (error) { return error instanceof Error ? error.message : 'Invalid table data.'; }
}
