// Excel runs a cell that starts with one of these as a formula. A user could choose such a name.
const FORMULA = /^\s*[=+\-@\t\r]/;

function cell(value) {
  const text = String(value ?? '');
  return `"${(FORMULA.test(text) ? `'${text}` : text).replaceAll('"', '""')}"`;
}

// The text of a CSV file. rows: arrays of cells, the first one has the titles.
// The mark at the start tells Excel that the file is UTF-8, so names in Urdu stay readable.
export const toCsv = (rows) => `\uFEFF${rows.map((row) => row.map(cell).join(',')).join('\r\n')}\r\n`;
