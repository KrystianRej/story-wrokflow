const MARKERS = ['expect(', 'assert.', 'assert(', '.should', 'toBe', 'toEqual', 'toMatch', 'toThrow', 'toHaveBeenCalled'];
const STRING = /'(?:\\.|[^'\\])*'|"(?:\\.|[^"\\])*"|`(?:\\.|[^`\\])*`/g;

const hasMarker = (line) => MARKERS.some((marker) => line.includes(marker));

function depthChange(line) {
  let change = 0;
  for (const char of line.replace(STRING, '')) {
    if ('([{'.includes(char)) change += 1;
    else if (')]}'.includes(char)) change -= 1;
  }
  return change;
}

// Each assertion statement: from a line with a marker to the line where its brackets balance, trimmed and joined.
export function assertionLines(source) {
  const lines = String(source).split(/\r?\n/).map((line) => line.trim());
  const statements = [];
  for (let at = 0; at < lines.length; at += 1) {
    if (!hasMarker(lines[at])) continue;
    let depth = depthChange(lines[at]);
    let end = at;
    while (depth > 0 && end + 1 < lines.length) {
      end += 1;
      depth += depthChange(lines[end]);
    }
    if (depth > 0) end = at;
    statements.push(lines.slice(at, end + 1).join(' '));
    at = end;
  }
  return statements;
}
