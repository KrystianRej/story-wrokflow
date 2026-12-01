import { test } from 'node:test';
import assert from 'node:assert/strict';
import { decide } from './no-push-while-red.mjs';
import { makeCtx, preToolUse, profileMarkdown, isDeny, REPO } from '../test-support/hook-ctx.mjs';

// Payload (hooks reference, preToolUse, camelCase): { sessionId, timestamp, cwd, toolName: 'bash'|'powershell', toolArgs: { command } }.
// ctx.run({ command, cwd }) is assumed to return { code, stdout, stderr }; the profile is read from
// <docsRepoPath>/workflow/profiles/<repo folder name>.md (see the report).
const trace = 'npm run trace:required';
const lines = Array.from({ length: 300 }, (_, i) => `out-${String(i + 1).padStart(4, '0')}`).join('\n');
const failingRun = () => ({ code: 1, stdout: lines, stderr: 'trace failed' });

test('[SW-FR-HOOK-4] denies git push when trace-required exits non-zero, with the last output lines in the reason', async () => {
  const { ctx } = makeCtx({ profile: profileMarkdown({ traceRequired: trace }), run: failingRun });
  const result = await decide(preToolUse('bash', { command: 'git push origin story/1234' }), ctx);
  assert.ok(isDeny(result), `denied: ${JSON.stringify(result)}`);
  assert.match(result.permissionDecisionReason, /out-0300/);
  assert.doesNotMatch(result.permissionDecisionReason, /out-0001\b/);
});

test('[SW-FR-HOOK-4] runs the profile command in the repo root', async () => {
  const { ctx, calls } = makeCtx({ profile: profileMarkdown({ traceRequired: trace }), run: failingRun });
  await decide(preToolUse('bash', { command: 'git push' }), ctx);
  assert.equal(calls.length, 1);
  assert.equal(calls[0][0].command, trace);
  assert.equal(calls[0][0].cwd.replace(/\\/g, '/').toLowerCase(), REPO.replace(/\\/g, '/').toLowerCase());
});

for (const [title, toolName, command] of [
  ['a powershell git push', 'powershell', 'git push'],
  ['git push with force-with-lease', 'bash', 'git push --force-with-lease origin main'],
  ['a chained add, commit and push', 'bash', 'git add . && git commit -m x && git push'],
]) {
  test(`[SW-FR-HOOK-4] denies ${title} while the trace check fails`, async () => {
    const { ctx } = makeCtx({ profile: profileMarkdown({ traceRequired: trace }), run: failingRun });
    const result = await decide(preToolUse(toolName, { command }), ctx);
    assert.ok(isDeny(result));
    assert.match(result.permissionDecisionReason, /out-0300/);
  });
}

test('[SW-FR-HOOK-4] lets git push through when trace-required exits zero', async () => {
  const { ctx, calls } = makeCtx({ profile: profileMarkdown({ traceRequired: trace }), run: () => ({ code: 0, stdout: 'ok', stderr: '' }) });
  assert.deepEqual(await decide(preToolUse('bash', { command: 'git push' }), ctx), {});
  assert.equal(calls.length, 1, 'the check ran');
});

for (const command of ['git status', 'git commit -m "wip"', 'npm test']) {
  test(`[SW-FR-HOOK-4] does not run the trace check for "${command}"`, async () => {
    const { ctx, calls } = makeCtx({ profile: profileMarkdown({ traceRequired: trace }), run: failingRun });
    assert.deepEqual(await decide(preToolUse('bash', { command }), ctx), {});
    assert.deepEqual(calls, []);
  });
}

test('[SW-FR-HOOK-5] returns {} for git push when the repo has no profile, and runs nothing', async () => {
  const { ctx, calls } = makeCtx({ profile: false, run: failingRun });
  assert.deepEqual(await decide(preToolUse('bash', { command: 'git push' }), ctx), {});
  assert.deepEqual(calls, []);
});

test('[SW-FR-HOOK-5] returns {} for git push when the profile has no trace-required command, and runs nothing', async () => {
  const { ctx, calls } = makeCtx({ profile: profileMarkdown({}), run: failingRun });
  assert.deepEqual(await decide(preToolUse('bash', { command: 'git push' }), ctx), {});
  assert.deepEqual(calls, []);
});
