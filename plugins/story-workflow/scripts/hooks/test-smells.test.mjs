import { test } from 'node:test';
import assert from 'node:assert/strict';
import { decide } from './test-smells.mjs';
import { makeCtx, preToolUse, isDeny, REPO } from '../test-support/hook-ctx.mjs';

// Payload (hooks reference, preToolUse, camelCase): { sessionId, timestamp, cwd, toolName: 'edit'|'create', toolArgs }.
// toolArgs assumed: edit { path, old_str, new_str }; create { path, file_text }. The profile's test-globs come from
// <docsRepoPath>/workflow/profiles/widgets.md and are `**/*.test.ts` and `**/*.spec.ts` in these tests.
// The smell names are assembled from parts so the repo's own test-smells guard does not read this file as a smell.
const ONLY = 'only';
const SKIP = 'skip';
const WAIT = 'waitFor' + 'Timeout';
const ZERO = '0';
const testFile = `${REPO}\\src\\thing.test.ts`;
const edit = (added, { path = testFile, old_str = 'it("a", () => {});' } = {}) =>
  preToolUse('edit', { path, old_str, new_str: `${old_str}\n${added}` });
const onlyLine = `  it.${ONLY}('x', () => {});`;
const onlyLineMark = `.${ONLY}(`;

const smells = [
  [`.${ONLY}(`, `  it.${ONLY}('runs alone', () => {});`],
  ['fit(', "  fit('runs alone', () => {});"],
  ['fdescribe(', "fdescribe('group', () => {});"],
  [`.${SKIP}(`, `  it.${SKIP}('later', () => {});`],
  ['xit(', "  xit('later', () => {});"],
  [`${WAIT}(`, `  await page.${WAIT}(500);`],
  ['sleep(', '  await sleep(1000);'],
  ['{ force: true }', "  await page.click('#go', { force: true });"],
  ['retries(', '  this.retries(3);'],
  [`expect.assertions(${ZERO})`, `  expect.assertions(${ZERO});`],
  ['jest.mock(', "  jest.mock('./thing');"],
  ['vi.mock(', "  vi.mock('./thing', () => ({}));"],
];
assert.ok(smells.length > 0);

for (const [smell, line] of smells) {
  test(`[SW-FR-HOOK-7] denies an edit that adds ${smell} and names the smell and the line`, async () => {
    const { ctx } = makeCtx();
    const result = await decide(edit(line), ctx);
    assert.ok(isDeny(result), `denied: ${JSON.stringify(result)}`);
    assert.ok(result.permissionDecisionReason.includes(smell), `names ${smell}: ${result.permissionDecisionReason}`);
    assert.ok(result.permissionDecisionReason.includes(line.trim()), `names the line: ${result.permissionDecisionReason}`);
  });
}

test('[SW-FR-HOOK-7] denies a new test file created with a smell', async () => {
  const { ctx } = makeCtx();
  const fileText = `describe('x', () => {\n  it.${ONLY}('a', () => {});\n});\n`;
  const result = await decide(preToolUse('create', { path: `${REPO}\\src\\new.spec.ts`, file_text: fileText }), ctx);
  assert.ok(isDeny(result));
  assert.ok(result.permissionDecisionReason.includes(onlyLineMark));
  assert.ok(result.permissionDecisionReason.includes(`it.${ONLY}('a', () => {});`));
});

test('[SW-FR-HOOK-7] denies a smell on line 10000 of a large new test file, within five seconds', async () => {
  const { ctx } = makeCtx();
  const body = Array.from({ length: 9999 }, (_, i) => `  expect(${i}).toBe(${i});`).join('\n');
  const input = preToolUse('create', { path: `${REPO}\\src\\big.test.ts`, file_text: `${body}\n${onlyLine}` });
  const started = Date.now();
  const result = await decide(input, ctx);
  assert.ok(Date.now() - started < 5000, 'finished within 5 seconds');
  assert.ok(isDeny(result));
  assert.ok(result.permissionDecisionReason.includes(onlyLine.trim()));
});

test('[SW-FR-HOOK-7] lets through an edit that touches a file outside the profile test-globs', async () => {
  const { ctx } = makeCtx();
  assert.deepEqual(await decide(edit(onlyLine, { path: `${REPO}\\src\\thing.ts` }), ctx), {});
});

test('[SW-FR-HOOK-7] lets through a clean edit to a test file', async () => {
  const { ctx } = makeCtx();
  assert.deepEqual(await decide(edit("  it('works', () => { expect(1).toBe(1); });"), ctx), {});
});

test('[SW-FR-HOOK-7] lets through a jest.mock of a module that is not the file under test', async () => {
  const { ctx } = makeCtx();
  assert.deepEqual(await decide(edit("  jest.mock('./clock');"), ctx), {});
});

test('[SW-FR-HOOK-7] does not deny a smell line that the edit leaves unchanged', async () => {
  const { ctx } = makeCtx();
  const old_str = `  it.${SKIP}('later', () => {});\n  const a = 1;`;
  const input = preToolUse('edit', { path: testFile, old_str, new_str: old_str.replace('const a = 1;', 'const a = 2;') });
  assert.deepEqual(await decide(input, ctx), {});
});

test('[SW-FR-HOOK-7] lets through a view of a test file', async () => {
  const { ctx } = makeCtx();
  assert.deepEqual(await decide(preToolUse('view', { path: testFile }), ctx), {});
});

test('[SW-FR-HOOK-7] reads the test globs of the profile: a path outside them is not checked', async () => {
  const { ctx } = makeCtx({ profile: '## Requirements\n\n| Key | Value |\n| --- | --- |\n| test-globs | `e2e/**/*.ts` |\n' });
  assert.deepEqual(await decide(edit(onlyLine), ctx), {}, 'src/thing.test.ts is outside e2e/**');
  const inE2e = preToolUse('create', { path: `${REPO}\\e2e\\flow.ts`, file_text: onlyLine });
  assert.ok(isDeny(await decide(inE2e, ctx)));
});

test('[SW-FR-HOOK-8] lets an added line pass when it ends with // smell-ok: <reason>', async () => {
  const { ctx } = makeCtx();
  const line = `  it.${SKIP}('later', () => {}); // smell-ok: upstream stub is down, bug 77`;
  assert.deepEqual(await decide(edit(line), ctx), {});
});

test('[SW-FR-HOOK-8] denies a smell line whose smell-ok comment has no reason', async () => {
  const { ctx } = makeCtx();
  const result = await decide(edit(`${onlyLine} // smell-ok:`), ctx);
  assert.ok(isDeny(result));
  assert.ok(result.permissionDecisionReason.includes(onlyLineMark));
});

test('[SW-FR-HOOK-8] lets the marked line pass but still denies another smell line added in the same edit', async () => {
  const { ctx } = makeCtx();
  const input = edit(`  it.${SKIP}('a', () => {}); // smell-ok: bug 12\n  it.${ONLY}('b', () => {});`);
  const result = await decide(input, ctx);
  assert.ok(isDeny(result));
  assert.ok(result.permissionDecisionReason.includes(`it.${ONLY}('b', () => {});`));
  assert.ok(!result.permissionDecisionReason.includes(`it.${SKIP}('a'`));
});
