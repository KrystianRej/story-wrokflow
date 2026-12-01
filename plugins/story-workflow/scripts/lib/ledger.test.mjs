import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseLedger, formatEntry, validateLine } from './ledger.mjs';

// Entry field names (an assumption CONTRACTS section 5 does not fix, see the report):
// red {row,file,title,commit,date,repo} green {row,file,commit,date,repo} unlocks {file,repo,reason}
// approval {part,who,link,date} ruleRow {row,repo} ruling {what,why,cost} lesson {what,rule,where}
const lines = {
  red: 'red: FR-LOGIN-1 · src/login.test.ts · refuses a wrong password · a1b2c3d · 2026-01-02T03:04:05Z · widgets',
  green: 'green: FR-LOGIN-1 · src/login.test.ts · e4f5a6b · 2026-01-03T10:00:00Z · widgets',
  unlocks: 'unlocks: src/login.test.ts · widgets · the row changed',
  approval: 'approval: acceptance-criteria · Ola Nowak · https://dev.example/wi/1234#c5 · 2026-01-02T09:00:00Z',
  ruleRow: 'rule-row: FR-LOGIN-1 · widgets',
  ruling: 'ruling: keep the old label · the PO said so · one more review',
  lesson: 'lesson: a red had no commit · record the commit with the red · test-first skill',
};

test('[SW-FR-LEDGER-1] parseLedger returns each of the seven kinds as an entry with its fields and ignores other lines', () => {
  const text = [
    '# Ledger',
    '',
    'free note about the day',
    lines.red,
    'noted: this is not a kind',
    lines.green,
    lines.unlocks,
    lines.approval,
    lines.ruleRow,
    lines.ruling,
    lines.lesson,
    '',
  ].join('\n');
  assert.deepEqual(parseLedger(text), {
    red: [{ row: 'FR-LOGIN-1', file: 'src/login.test.ts', title: 'refuses a wrong password', commit: 'a1b2c3d', date: '2026-01-02T03:04:05Z', repo: 'widgets' }],
    green: [{ row: 'FR-LOGIN-1', file: 'src/login.test.ts', commit: 'e4f5a6b', date: '2026-01-03T10:00:00Z', repo: 'widgets' }],
    unlocks: [{ file: 'src/login.test.ts', repo: 'widgets', reason: 'the row changed' }],
    approval: [{ part: 'acceptance-criteria', who: 'Ola Nowak', link: 'https://dev.example/wi/1234#c5', date: '2026-01-02T09:00:00Z' }],
    ruleRow: [{ row: 'FR-LOGIN-1', repo: 'widgets' }],
    ruling: [{ what: 'keep the old label', why: 'the PO said so', cost: 'one more review' }],
    lesson: [{ what: 'a red had no commit', rule: 'record the commit with the red', where: 'test-first skill' }],
  });
});

test('[SW-FR-LEDGER-1] parseLedger keeps several entries of one kind in file order, with CRLF line ends', () => {
  const text = [
    'rule-row: FR-A-1 · widgets',
    'rule-row: FR-A-2 · bff',
    'rule-row: FR-A-3 · widgets',
  ].join('\r\n');
  assert.deepEqual(parseLedger(text).ruleRow, [
    { row: 'FR-A-1', repo: 'widgets' },
    { row: 'FR-A-2', repo: 'bff' },
    { row: 'FR-A-3', repo: 'widgets' },
  ]);
});

test('[SW-FR-LEDGER-1] parseLedger of an empty text has an empty list for every kind', () => {
  assert.deepEqual(parseLedger(''), { red: [], green: [], unlocks: [], approval: [], ruleRow: [], ruling: [], lesson: [] });
});

test('[SW-FR-LEDGER-1] formatEntry writes a red as one line in the CONTRACTS format', () => {
  const line = formatEntry('red', {
    row: 'FR-LOGIN-1', file: 'src/login.test.ts', title: 'refuses a wrong password', commit: 'a1b2c3d', date: '2026-01-02T03:04:05Z', repo: 'widgets',
  });
  assert.equal(line, lines.red);
});

test('[SW-FR-LEDGER-1] formatEntry of an unlocks entry parses back to the same fields', () => {
  const fields = { file: 'src/a.test.ts', repo: 'bff', reason: 'row retired' };
  const line = formatEntry('unlocks', fields);
  assert.equal(line, 'unlocks: src/a.test.ts · bff · row retired');
  assert.deepEqual(parseLedger(line).unlocks, [fields]);
});

for (const [kind, line] of Object.entries(lines)) {
  test(`[SW-FR-LEDGER-2] validateLine accepts a well-formed ${kind} line`, () => {
    assert.equal(validateLine(line), null);
  });
}

test('[SW-FR-LEDGER-2] validateLine accepts a free note', () => {
  assert.equal(validateLine('just a note, no kind'), null);
});

test('[SW-FR-LEDGER-2] validateLine names the kind and the expected fields when a red has five fields', () => {
  const message = validateLine('red: FR-LOGIN-1 · src/login.test.ts · a title · a1b2c3d · 2026-01-02T03:04:05Z');
  assert.equal(typeof message, 'string');
  assert.match(message, /red/);
  assert.match(message, /commit/);
  assert.match(message, /repo/);
});

test('[SW-FR-LEDGER-2] validateLine refuses a red that has seven fields', () => {
  const message = validateLine(`${lines.red} · extra`);
  assert.equal(typeof message, 'string');
  assert.match(message, /red/);
});

test('[SW-FR-LEDGER-2] validateLine names the kind when an approval has two fields', () => {
  const message = validateLine('approval: design-doc · Ola Nowak');
  assert.equal(typeof message, 'string');
  assert.match(message, /approval/);
});

test('[SW-FR-LEDGER-2] validateLine refuses a rule-row with three fields', () => {
  const message = validateLine('rule-row: FR-A-1 · widgets · bff');
  assert.equal(typeof message, 'string');
  assert.match(message, /rule-row/);
});
