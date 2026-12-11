/** Quoted CSV shared by charts and general tables. */
export function parseCsv(csv: string): string[][] {
  if (csv.length > 200000) throw new Error('Use a CSV smaller than 200 KB.');
  const records: string[][] = [];
  let row: string[] = [], cell = '', quoted = false, closedQuote = false;
  const pushCell = () => { row.push(cell.trim()); cell = ''; closedQuote = false; };
  const pushRow = () => { pushCell(); if (row.some(Boolean)) records.push(row); row = []; };
  const input = csv.replace(/^\uFEFF/, '');
  for (let index = 0; index < input.length; index++) {
    const char = input[index];
    if (quoted) {
      if (char === '"' && input[index + 1] === '"') { cell += '"'; index++; }
      else if (char === '"') { quoted = false; closedQuote = true; }
      else cell += char;
    } else if (char === '"') {
      if (cell.trim() || closedQuote) throw new Error('Unexpected quote in CSV.');
      cell = ''; quoted = true;
    } else if (char === ',') pushCell();
    else if (char === '\n' || char === '\r') {
      pushRow(); if (char === '\r' && input[index + 1] === '\n') index++;
    } else {
      if (closedQuote && char.trim()) throw new Error('Unexpected text after a CSV quote.');
      if (!closedQuote) cell += char;
    }
  }
  if (quoted) throw new Error('Close the quoted CSV value.');
  pushRow();
  return records;
}

export const encodeCsv = (rows: string[][]) => rows.map(row => row.map(value => /[",\r\n]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value).join(',')).join('\n');
