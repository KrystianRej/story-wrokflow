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

test('[SW-NFR-PERF-1] denies a smell on the last of 10,000 added lines, in a create and in an apply_patch, each within five seconds', async () => {
  const { ctx } = makeCtx();
  const body = Array.from({ length: 9999 }, (_, i) => `  expect(${i}).toBe(${i});`);
  const created = preToolUse('create', { path: `${REPO}\\src\\huge.test.ts`, file_text: [...body, onlyLine].join('\n') });
  const patch = ['--- a/src/huge.test.ts', '+++ b/src/huge.test.ts', '@@ -0,0 +1,10000 @@', ...[...body, onlyLine].map((line) => `+${line}`)].join('\n');
  for (const input of [created, preToolUse('apply_patch', { input: patch })]) {
    const started = Date.now();
    const result = await decide(input, ctx);
    const elapsed = Date.now() - started;
    assert.ok(elapsed < 5000, `took ${elapsed} ms`);
    assert.ok(isDeny(result), `denied: ${JSON.stringify(result).slice(0, 200)}`);
    assert.ok(result.permissionDecisionReason.includes(onlyLine.trim()));
  }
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

const specFile = `${REPO}\\src\\booking.service.spec.ts`;
const specEdit = (added) => preToolUse('edit', { path: specFile, old_str: 'const a = 1;', new_str: `const a = 1;\n${added}` });

for (const [title, line, denied] of [
  ['a mock of the file under test with a dotted name', "  jest.mock('./booking.service');", true],
  ['a mock of the file under test with its extension', "  jest.mock('./booking.service.ts');", true],
  ['a vi.mock of the file under test in another folder', "  vi.mock('../services/booking.service', () => ({}));", true],
  ['a mock of a sibling that shares the first name part', "  jest.mock('./booking.repository');", false],
  ['a mock of a module with a similar stem', "  jest.mock('./booking.service.helpers');", false],
  ['a mock of a package', "  jest.mock('axios');", false],
]) {
  test(`[SW-FR-HOOK-7] ${denied ? 'denies' : 'lets through'} ${title} in a spec file`, async () => {
    const { ctx } = makeCtx();
    const result = await decide(specEdit(line), ctx);
    if (denied) {
      assert.ok(isDeny(result), `denied: ${JSON.stringify(result)}`);
      assert.ok(result.permissionDecisionReason.includes(line.trim()));
    } else {
      assert.deepEqual(result, {});
    }
  });
}

const unified = (file, added, removed = []) => [
  `--- a/${file}`,
  `+++ b/${file}`,
  '@@ -1,2 +1,3 @@',
  ' const a = 1;',
  ...removed.map((line) => `-${line}`),
  ...added.map((line) => `+${line}`),
  ' const b = 2;',
].join('\n');

test('[SW-FR-HOOK-7] denies an apply_patch unified diff that adds a smell to a test file, naming the smell and the line', async () => {
  const { ctx } = makeCtx();
  const result = await decide(preToolUse('apply_patch', { input: unified('src/thing.test.ts', [onlyLine]) }), ctx);
  assert.ok(isDeny(result), `denied: ${JSON.stringify(result)}`);
  assert.ok(result.permissionDecisionReason.includes(onlyLineMark));
  assert.ok(result.permissionDecisionReason.includes(onlyLine.trim()));
});

test('[SW-FR-HOOK-7] denies an apply_patch in the begin-patch format when the patch comes as a plain string', async () => {
  const { ctx } = makeCtx();
  const patch = ['*** Begin Patch', '*** Update File: src/thing.test.ts', '@@', ' const a = 1;', `+${onlyLine}`, '*** End Patch'].join('\n');
  const result = await decide(preToolUse('apply_patch', patch), ctx);
  assert.ok(isDeny(result), `denied: ${JSON.stringify(result)}`);
  assert.ok(result.permissionDecisionReason.includes(onlyLine.trim()));
});

test('[SW-FR-HOOK-7] reads the patch from the patch field and checks a file added by it', async () => {
  const { ctx } = makeCtx();
  const patch = ['*** Begin Patch', '*** Add File: src/new.spec.ts', `+  it.${SKIP}('later', () => {});`, '*** End Patch'].join('\n');
  const result = await decide(preToolUse('apply_patch', { patch }), ctx);
  assert.ok(isDeny(result), `denied: ${JSON.stringify(result)}`);
  assert.ok(result.permissionDecisionReason.includes(`.${SKIP}(`));
});

test('[SW-FR-HOOK-7] an apply_patch smell in a file outside the test globs passes, while a test file in the same patch is still checked', async () => {
  const { ctx } = makeCtx();
  const outside = unified('src/thing.ts', [onlyLine]);
  assert.deepEqual(await decide(preToolUse('apply_patch', { input: outside }), ctx), {});
  const both = `${outside}\n${unified('src/other.test.ts', [`  it.${SKIP}('later', () => {});`])}`;
  const result = await decide(preToolUse('apply_patch', { input: both }), ctx);
  assert.ok(isDeny(result));
  assert.ok(result.permissionDecisionReason.includes('src/other.test.ts'));
  assert.ok(!result.permissionDecisionReason.includes(onlyLine.trim()));
});

test('[SW-FR-HOOK-7] an apply_patch that only removes or keeps a smell line passes', async () => {
  const { ctx } = makeCtx();
  const removing = unified('src/thing.test.ts', [], [onlyLine]);
  assert.deepEqual(await decide(preToolUse('apply_patch', { input: removing }), ctx), {});
  const keeping = ['--- a/src/thing.test.ts', '+++ b/src/thing.test.ts', '@@ -1 +1 @@', ` ${onlyLine}`].join('\n');
  assert.deepEqual(await decide(preToolUse('apply_patch', { input: keeping }), ctx), {});
});

test('[SW-FR-HOOK-8] an apply_patch line that ends with smell-ok and a reason passes', async () => {
  const { ctx } = makeCtx();
  const line = `  it.${SKIP}('later', () => {}); // smell-ok: upstream stub is down, bug 77`;
  assert.deepEqual(await decide(preToolUse('apply_patch', { input: unified('src/thing.test.ts', [line]) }), ctx), {});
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
