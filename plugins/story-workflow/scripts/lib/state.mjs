const ORDER = ['work-item', 'parent', 'type', 'step', 'hotfix', 'repos', 'branches', 'parts', 'skipped', 'approved-ac', 'docs-pr'];
const FIRST_LINE = new Set(['work-item', 'parent', 'type']);
const PAIR = /^([a-z][a-z0-9-]*):(.*)$/;

export function parseState(text) {
  const state = {};
  for (const line of String(text).split(/\r?\n/)) {
    let last = null;
    for (const segment of line.split(' · ')) {
      const match = PAIR.exec(segment);
      if (match) {
        last = match[1];
        state[last] = match[2].trim();
      } else if (last) {
        state[last] = `${state[last]} · ${segment}`.trim();
      }
    }
  }
  return state;
}

export function formatState(obj) {
  const keys = [...ORDER.filter((k) => k in obj), ...Object.keys(obj).filter((k) => !ORDER.includes(k))];
  const head = keys.filter((k) => FIRST_LINE.has(k)).map((k) => `${k}: ${obj[k]}`.trimEnd());
  const rest = keys.filter((k) => !FIRST_LINE.has(k)).map((k) => `${k}: ${obj[k]}`.trimEnd());
  const lines = head.length ? [head.join(' · '), ...rest] : rest;
  return `${lines.join('\n')}\n`;
}
