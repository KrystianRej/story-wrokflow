export function splitCells(line) {
  return line.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map((cell) => cell.trim());
}

export const isSeparator = (cells) => cells.every((cell) => /^:?-+:?$/.test(cell));

// Reads { id, text } from every table that has an ID column and a Requirement column.
export function parseRows(markdown) {
  const rows = [];
  let columns = null;
  for (const line of String(markdown).split(/\r?\n/)) {
    if (!line.trim().startsWith('|')) {
      columns = null;
      continue;
    }
    const cells = splitCells(line);
    if (isSeparator(cells)) continue;
    if (!columns) {
      const id = cells.indexOf('ID');
      const text = cells.indexOf('Requirement');
      columns = id >= 0 && text >= 0 ? { id, text } : { skip: true };
    } else if (!columns.skip) {
      rows.push({ id: cells[columns.id] ?? '', text: cells[columns.text] ?? '' });
    }
  }
  return rows;
}
