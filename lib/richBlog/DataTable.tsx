import { parseTableData } from './tableData';
import type { DataTableBlock } from './types';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from './shadcn/table';

export function DataTable({ block, captionId }: { block: DataTableBlock; captionId?: string }) {
  let data;
  try { data = parseTableData(block.data || ''); }
  catch { return <p className="rich-blog-note">Add valid CSV data to display this table.</p>; }
  return <Table aria-label={block.title || 'Article data'} aria-describedby={block.caption ? captionId : undefined}>
    <TableHeader><TableRow>{data.headers.map((header, index) => <TableHead key={index} scope="col">{header}</TableHead>)}</TableRow></TableHeader>
    <TableBody>{data.rows.map((row, index) => <TableRow key={index}>{row.map((value, column) => column === 0 && block.firstColumnHeader !== false
      ? <TableHead key={column} scope="row">{value}</TableHead>
      : <TableCell key={column}>{value}</TableCell>)}</TableRow>)}</TableBody>
  </Table>;
}
