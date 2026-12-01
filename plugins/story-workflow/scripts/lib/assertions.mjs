const MARKERS = ['expect(', 'assert.', 'assert(', '.should', 'toBe', 'toEqual', 'toMatch', 'toThrow', 'toHaveBeenCalled'];

export function assertionLines(source) {
  return String(source)
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => MARKERS.some((marker) => line.includes(marker)));
}
