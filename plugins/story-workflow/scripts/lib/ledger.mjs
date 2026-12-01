const KINDS = {
  red: { key: 'red', fields: ['row', 'file', 'title', 'commit', 'date', 'repo'] },
  green: { key: 'green', fields: ['row', 'file', 'commit', 'date', 'repo'] },
  unlocks: { key: 'unlocks', fields: ['file', 'repo', 'reason'] },
  approval: { key: 'approval', fields: ['part', 'who', 'link', 'date'] },
  'rule-row': { key: 'ruleRow', fields: ['row', 'repo'] },
  ruling: { key: 'ruling', fields: ['what', 'why', 'cost'] },
  lesson: { key: 'lesson', fields: ['what', 'rule', 'where'] },
};
const SEPARATOR = ' · ';

function split(line) {
  const match = /^([a-z-]+):\s?(.*)$/.exec(line);
  if (!match || !Object.hasOwn(KINDS, match[1])) return null;
  return { kind: match[1], parts: match[2].split(SEPARATOR).map((p) => p.trim()) };
}

export function parseLedger(text) {
  const ledger = {};
  for (const { key } of Object.values(KINDS)) ledger[key] = [];
  for (const line of String(text).split(/\r?\n/)) {
    const entry = split(line);
    if (!entry) continue;
    const { key, fields } = KINDS[entry.kind];
    if (entry.parts.length !== fields.length) continue;
    ledger[key].push(Object.fromEntries(fields.map((f, i) => [f, entry.parts[i]])));
  }
  return ledger;
}

export function formatEntry(kind, fields) {
  const spec = KINDS[kind];
  if (!spec) throw new Error(`unknown ledger kind: ${kind}`);
  return `${kind}: ${spec.fields.map((f) => fields[f] ?? '').join(SEPARATOR)}`;
}

export function validateLine(line) {
  const entry = split(String(line));
  if (!entry) return null;
  const { fields } = KINDS[entry.kind];
  if (entry.parts.length === fields.length && entry.parts.every((p) => p !== '')) return null;
  return `${entry.kind}: expected ${fields.length} fields separated by "${SEPARATOR.trim()}" (${fields.join(', ')}), found ${entry.parts.length}`;
}
