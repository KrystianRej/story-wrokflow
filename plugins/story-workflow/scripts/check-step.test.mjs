import { test } from 'node:test';
import assert from 'node:assert/strict';
import { checkStep } from './check-step.mjs';

// Input shapes assumed (see the report): state is parseState output; ledger is parseLedger output;
// approvedAc and capabilityRows are lists of { id, text }; lockViolations is the lockViolations list.
const emptyLedger = { red: [], green: [], unlocks: [], approval: [], ruleRow: [], ruling: [], lesson: [] };
const base = {
  state: { repos: 'widgets=C:\\work\\widgets', parts: 'rows, plan', hotfix: 'no' },
  ledger: emptyLedger,
  approvedAc: [],
  capabilityRows: [],
  lockViolations: [],
};
const run = (overrides) => checkStep({ ...base, ...overrides });
const ok = { ok: true, problems: [] };
const approval = (part) => ({ part, who: 'Ola Nowak', link: 'https://dev.example/c1', date: '2026-01-02T09:00:00Z' });
const red = (row, repo) => ({ row, file: 'a.test.ts', title: 't', commit: 'abc1234', date: '2026-01-01T00:00:00Z', repo });
const green = (row, repo) => ({ row, file: 'a.test.ts', commit: 'def5678', date: '2026-01-02T00:00:00Z', repo });

test('[SW-FR-STEP-1] understand passes when repos and parts are present', () => {
  assert.deepEqual(run({ step: 'understand' }), ok);
});

test('[SW-FR-STEP-1] understand refuses an empty repos and names the key', () => {
  const result = run({ step: 'understand', state: { ...base.state, repos: '' } });
  assert.equal(result.ok, false);
  assert.equal(result.problems.length, 1);
  assert.match(result.problems[0], /repos/);
});

test('[SW-FR-STEP-1] understand refuses a missing repos key and names it', () => {
  const { repos, ...state } = base.state;
  const result = run({ step: 'understand', state });
  assert.equal(result.ok, false);
  assert.match(result.problems.join('\n'), /repos/);
});

test('[SW-FR-STEP-1] understand refuses a missing parts key and names only parts', () => {
  const { parts, ...state } = base.state;
  const result = run({ step: 'understand', state });
  assert.equal(result.ok, false);
  assert.equal(result.problems.length, 1);
  assert.match(result.problems[0], /parts/);
  assert.doesNotMatch(result.problems[0], /repos/);
});

test('[SW-FR-STEP-2] requirements refuses acceptance-criteria in parts without an approval and names it', () => {
  const result = run({ step: 'requirements', state: { ...base.state, parts: 'acceptance-criteria, rows' } });
  assert.equal(result.ok, false);
  assert.equal(result.problems.length, 1);
  assert.match(result.problems[0], /acceptance-criteria/);
});

test('[SW-FR-STEP-2] requirements refuses design-doc in parts without an approval and names it', () => {
  const result = run({
    step: 'requirements',
    state: { ...base.state, parts: 'acceptance-criteria, design-doc' },
    ledger: { ...emptyLedger, approval: [approval('acceptance-criteria')] },
  });
  assert.equal(result.ok, false);
  assert.equal(result.problems.length, 1);
  assert.match(result.problems[0], /design-doc/);
});

test('[SW-FR-STEP-2] requirements passes when each listed part has its approval', () => {
  const result = run({
    step: 'requirements',
    state: { ...base.state, parts: 'acceptance-criteria, design-doc, rows' },
    ledger: { ...emptyLedger, approval: [approval('acceptance-criteria'), approval('design-doc')] },
  });
  assert.deepEqual(result, ok);
});

test('[SW-FR-STEP-2] requirements passes when parts lists neither approved part', () => {
  assert.deepEqual(run({ step: 'requirements', state: { ...base.state, parts: 'rows, plan' } }), ok);
});

test('[SW-FR-STEP-3] build refuses a rule-row with no red and names the row', () => {
  const result = run({ step: 'build', ledger: { ...emptyLedger, ruleRow: [{ row: 'FR-LOGIN-2', repo: 'widgets' }] } });
  assert.equal(result.ok, false);
  assert.equal(result.problems.length, 1);
  assert.match(result.problems[0], /FR-LOGIN-2/);
});

test('[SW-FR-STEP-3] build refuses when the red is for the same row in another repo', () => {
  const result = run({
    step: 'build',
    ledger: { ...emptyLedger, ruleRow: [{ row: 'FR-LOGIN-2', repo: 'widgets' }], red: [red('FR-LOGIN-2', 'bff')] },
  });
  assert.equal(result.ok, false);
  assert.match(result.problems.join('\n'), /FR-LOGIN-2/);
});

test('[SW-FR-STEP-3] build passes when each rule-row has a red for its row and repo', () => {
  const result = run({
    step: 'build',
    ledger: {
      ...emptyLedger,
      ruleRow: [{ row: 'FR-LOGIN-2', repo: 'widgets' }, { row: 'FR-LOGIN-3', repo: 'bff' }],
      red: [red('FR-LOGIN-2', 'widgets'), red('FR-LOGIN-3', 'bff')],
    },
  });
  assert.deepEqual(result, ok);
});

test('[SW-FR-STEP-3] build refuses when lockViolations is not empty and names the test file', () => {
  const result = run({
    step: 'build',
    lockViolations: [{ testFile: 'src/login.test.ts', repo: 'widgets', removed: ['expect(a).toBe(1);'], added: [] }],
  });
  assert.equal(result.ok, false);
  assert.match(result.problems.join('\n'), /src\/login\.test\.ts/);
});

test('[SW-FR-STEP-4] build refuses an approved row whose ID is still AC-n and names it', () => {
  const result = run({
    step: 'build',
    approvedAc: [{ id: 'AC-2', text: 'When a visitor opens the page, the page shall show the form.' }],
    capabilityRows: [{ id: 'FR-FORM-1', text: 'When a visitor opens the page, the page shall show the form.' }],
  });
  assert.equal(result.ok, false);
  assert.match(result.problems.join('\n'), /AC-2/);
});

test('[SW-FR-STEP-4] build refuses an approved row whose text differs from the capability row and names it', () => {
  const result = run({
    step: 'build',
    approvedAc: [{ id: 'FR-FORM-1', text: 'When a visitor opens the page, the page shall show the form.' }],
    capabilityRows: [{ id: 'FR-FORM-1', text: 'When a visitor opens the page, the page shall show the long form.' }],
  });
  assert.equal(result.ok, false);
  assert.equal(result.problems.length, 1);
  assert.match(result.problems[0], /FR-FORM-1/);
});

test('[SW-FR-STEP-4] build passes when every approved row matches its capability row', () => {
  const text = 'When a visitor opens the page, the page shall show the form.';
  const result = run({
    step: 'build',
    approvedAc: [{ id: 'FR-FORM-1', text }],
    capabilityRows: [{ id: 'FR-FORM-1', text }, { id: 'FR-FORM-2', text: 'Another row.' }],
  });
  assert.deepEqual(result, ok);
});

test('[SW-FR-STEP-4] ship refuses an approved row whose text differs and names it', () => {
  const result = run({
    step: 'ship',
    approvedAc: [{ id: 'FR-FORM-1', text: 'Old text shall hold.' }],
    capabilityRows: [{ id: 'FR-FORM-1', text: 'New text shall hold.' }],
  });
  assert.equal(result.ok, false);
  assert.match(result.problems.join('\n'), /FR-FORM-1/);
});

test('[SW-FR-STEP-4] ship refuses an approved row whose ID is still AC-n', () => {
  const result = run({ step: 'ship', approvedAc: [{ id: 'AC-1', text: 'x shall y.' }], capabilityRows: [] });
  assert.equal(result.ok, false);
  assert.match(result.problems.join('\n'), /AC-1/);
});

test('[SW-FR-STEP-4] ship passes when every approved row matches', () => {
  const result = run({
    step: 'ship',
    approvedAc: [{ id: 'FR-FORM-1', text: 'x shall y.' }],
    capabilityRows: [{ id: 'FR-FORM-1', text: 'x shall y.' }],
  });
  assert.deepEqual(result, ok);
});

test('[SW-FR-STEP-5] prove refuses a red with no green and names the row', () => {
  const result = run({ step: 'prove', ledger: { ...emptyLedger, red: [red('FR-LOGIN-2', 'widgets')] } });
  assert.equal(result.ok, false);
  assert.equal(result.problems.length, 1);
  assert.match(result.problems[0], /FR-LOGIN-2/);
});

test('[SW-FR-STEP-5] prove refuses a red whose green is for the same row in another repo', () => {
  const result = run({
    step: 'prove',
    ledger: { ...emptyLedger, red: [red('FR-LOGIN-2', 'widgets')], green: [green('FR-LOGIN-2', 'bff')] },
  });
  assert.equal(result.ok, false);
  assert.match(result.problems.join('\n'), /FR-LOGIN-2/);
});

test('[SW-FR-STEP-5] prove passes when each red has a green for its row and repo', () => {
  const result = run({
    step: 'prove',
    ledger: { ...emptyLedger, red: [red('FR-LOGIN-2', 'widgets')], green: [green('FR-LOGIN-2', 'widgets')] },
  });
  assert.deepEqual(result, ok);
});

const needsApproval = { ...base.state, parts: 'acceptance-criteria, design-doc, rows', hotfix: 'yes' };

test('[SW-FR-STEP-6] a hotfix skips the requirements refusals at the requirements step', () => {
  assert.deepEqual(run({ step: 'requirements', state: needsApproval }), ok);
});

test('[SW-FR-STEP-6] the same state without hotfix is refused at the requirements step', () => {
  const result = run({ step: 'requirements', state: { ...needsApproval, hotfix: 'no' } });
  assert.equal(result.ok, false);
  assert.equal(result.problems.length, 2);
});

for (const step of ['build', 'prove', 'ship']) {
  test(`[SW-FR-STEP-6] ${step} applies no approval refusal for an unapproved part, hotfix or not`, () => {
    assert.deepEqual(run({ step, state: { ...needsApproval, hotfix: 'no' } }), ok);
    assert.deepEqual(run({ step, state: needsApproval }), ok);
  });
}

test('[SW-FR-STEP-6] a step name outside the five is refused and named', () => {
  const result = run({ step: 'deploy' });
  assert.equal(result.ok, false);
  assert.match(result.problems.join('\n'), /deploy/);
});

test('[SW-FR-STEP-6] a missing step name is refused', () => {
  assert.equal(run({ step: undefined }).ok, false);
});

test('[SW-FR-STEP-7] understand refuses a repos value that still holds a placeholder and names repos', () => {
  const result = run({ step: 'understand', state: { ...base.state, repos: '<name>=<path>' } });
  assert.equal(result.ok, false);
  assert.equal(result.problems.length, 1);
  assert.match(result.problems[0], /repos/);
});

test('[SW-FR-STEP-7] understand refuses a parts value that still holds a placeholder and names parts', () => {
  const result = run({ step: 'understand', state: { ...base.state, parts: 'rows, <part>' } });
  assert.equal(result.ok, false);
  assert.equal(result.problems.length, 1);
  assert.match(result.problems[0], /parts/);
});
