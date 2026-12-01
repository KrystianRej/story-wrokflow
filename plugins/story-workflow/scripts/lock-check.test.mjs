import { test } from 'node:test';
import assert from 'node:assert/strict';
import { lockViolations } from './lock-check.mjs';

// Dependency shapes assumed (see the report): ledger is the parseLedger result;
// readAtCommit({ repo, commit, file }) and readNow({ repo, file }) return the file text or throw.
const emptyLedger = { red: [], green: [], unlocks: [], approval: [], ruleRow: [], ruling: [], lesson: [] };
const red = (file, repo, commit = 'abc1234', row = 'FR-A-1') => ({ row, file, title: 't', commit, date: '2026-01-01T00:00:00Z', repo });

function fakes(before, now) {
  const key = (repo, file) => `${repo}:${file}`;
  return {
    readAtCommit: ({ repo, commit, file }) => {
      const k = key(repo, file);
      if (!(k in before) || before[k] === null) throw new Error(`fatal: invalid object name ${commit}`);
      return before[k];
    },
    readNow: ({ repo, file }) => {
      const k = key(repo, file);
      if (!(k in now)) throw new Error(`ENOENT ${file}`);
      return now[k];
    },
  };
}
const pick = ({ testFile, repo, removed, added }) => ({ testFile, repo, removed, added });

test('[SW-FR-LOCK-1] lockViolations reports the removed and added assertion lines of a changed test', async () => {
  const before = 'it("a", () => {\n  const x = 1;\n  expect(a).toBe(1);\n  expect(b).toBe(2);\n});\n';
  const now = 'it("a", () => {\n  const x = 99;\n  expect(a).toBe(1);\n  expect(b).toBe(3);\n});\n';
  const { readAtCommit, readNow } = fakes({ 'widgets:src/a.test.ts': before }, { 'widgets:src/a.test.ts': now });
  const result = await lockViolations({ ledger: { ...emptyLedger, red: [red('src/a.test.ts', 'widgets')] }, readAtCommit, readNow });
  assert.deepEqual(result.map(pick), [
    { testFile: 'src/a.test.ts', repo: 'widgets', removed: ['expect(b).toBe(2);'], added: ['expect(b).toBe(3);'] },
  ]);
});

test('[SW-FR-LOCK-1] lockViolations reports a deleted assertion with nothing added', async () => {
  const before = 'expect(a).toBe(1);\nexpect(b).toBe(2);\n';
  const now = 'expect(a).toBe(1);\n';
  const { readAtCommit, readNow } = fakes({ 'bff:t.test.ts': before }, { 'bff:t.test.ts': now });
  const result = await lockViolations({ ledger: { ...emptyLedger, red: [red('t.test.ts', 'bff')] }, readAtCommit, readNow });
  assert.deepEqual(result.map(pick), [{ testFile: 't.test.ts', repo: 'bff', removed: ['expect(b).toBe(2);'], added: [] }]);
});

test('[SW-FR-LOCK-1] lockViolations passes the red record to readAtCommit: repo, commit and file', async () => {
  const seen = [];
  const readAtCommit = (args) => { seen.push(args); return 'expect(a).toBe(1);'; };
  const readNow = () => 'expect(a).toBe(1);';
  await lockViolations({ ledger: { ...emptyLedger, red: [red('src/a.test.ts', 'widgets', 'deadbee')] }, readAtCommit, readNow });
  assert.deepEqual(seen, [{ repo: 'widgets', commit: 'deadbee', file: 'src/a.test.ts' }]);
});

test('[SW-FR-LOCK-1] lockViolations reports nothing when only lines other than assertions changed, indentation included', async () => {
  const before = 'const x = 1;\n  expect(a).toBe(1);\n';
  const now = 'const x = 2;\n// a new comment\n      expect(a).toBe(1);\n';
  const { readAtCommit, readNow } = fakes({ 'widgets:a.test.ts': before }, { 'widgets:a.test.ts': now });
  const result = await lockViolations({ ledger: { ...emptyLedger, red: [red('a.test.ts', 'widgets')] }, readAtCommit, readNow });
  assert.deepEqual(result, []);
});

test('[SW-FR-LOCK-1] lockViolations reports only the files whose assertions changed, among several reds', async () => {
  const { readAtCommit, readNow } = fakes(
    { 'widgets:a.test.ts': 'expect(1).toBe(1);', 'widgets:b.test.ts': 'expect(2).toBe(2);' },
    { 'widgets:a.test.ts': 'expect(1).toBe(1);', 'widgets:b.test.ts': 'expect(2).toBe(3);' },
  );
  const ledger = { ...emptyLedger, red: [red('a.test.ts', 'widgets'), red('b.test.ts', 'widgets')] };
  const result = await lockViolations({ ledger, readAtCommit, readNow });
  assert.deepEqual(result.map((v) => v.testFile), ['b.test.ts']);
});

test('[SW-FR-LOCK-2] lockViolations does not report a file that an unlocks entry names for that repo', async () => {
  const { readAtCommit, readNow } = fakes({ 'widgets:a.test.ts': 'expect(1).toBe(1);' }, { 'widgets:a.test.ts': 'expect(1).toBe(2);' });
  const ledger = {
    ...emptyLedger,
    red: [red('a.test.ts', 'widgets')],
    unlocks: [{ file: 'a.test.ts', repo: 'widgets', reason: 'the row changed' }],
  };
  assert.deepEqual(await lockViolations({ ledger, readAtCommit, readNow }), []);
});

test('[SW-FR-LOCK-2] an unlocks entry for one repo does not unlock the same file name in another repo', async () => {
  const { readAtCommit, readNow } = fakes(
    { 'widgets:a.test.ts': 'expect(1).toBe(1);', 'bff:a.test.ts': 'expect(1).toBe(1);' },
    { 'widgets:a.test.ts': 'expect(1).toBe(2);', 'bff:a.test.ts': 'expect(1).toBe(2);' },
  );
  const ledger = {
    ...emptyLedger,
    red: [red('a.test.ts', 'widgets'), red('a.test.ts', 'bff')],
    unlocks: [{ file: 'a.test.ts', repo: 'widgets', reason: 'the row changed' }],
  };
  const result = await lockViolations({ ledger, readAtCommit, readNow });
  assert.deepEqual(result.map((v) => [v.testFile, v.repo]), [['a.test.ts', 'bff']]);
});

test('[SW-FM-2] lockViolations reports a file with a reason when git show fails because the red commit is gone', async () => {
  const { readAtCommit, readNow } = fakes({ 'widgets:gone.test.ts': null, 'widgets:ok.test.ts': 'expect(1).toBe(1);' }, {
    'widgets:gone.test.ts': 'expect(1).toBe(1);',
    'widgets:ok.test.ts': 'expect(1).toBe(1);',
  });
  const ledger = { ...emptyLedger, red: [red('gone.test.ts', 'widgets', 'f00dcafe'), red('ok.test.ts', 'widgets')] };
  const result = await lockViolations({ ledger, readAtCommit, readNow });
  assert.equal(result.length, 1);
  assert.equal(result[0].testFile, 'gone.test.ts');
  assert.equal(result[0].repo, 'widgets');
  assert.equal(typeof result[0].reason, 'string');
  assert.notEqual(result[0].reason, '');
});
