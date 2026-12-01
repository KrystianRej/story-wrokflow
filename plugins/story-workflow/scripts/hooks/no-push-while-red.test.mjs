import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { decide } from './no-push-while-red.mjs';
import { runCommand } from '../lib/run.mjs';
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

test('[SW-FR-HOOK-4] a trace command that runs out of time counts as no answer and gives {}', async () => {
  const { ctx } = makeCtx({ profile: profileMarkdown({ traceRequired: trace }), run: () => ({ code: 124, timedOut: true, stdout: lines, stderr: '' }) });
  assert.deepEqual(await decide(preToolUse('bash', { command: 'git push' }), ctx), {});
});

test('[SW-FR-HOOK-4] a trace command that itself exits with 124 is still a failed check', async () => {
  const { ctx } = makeCtx({ profile: profileMarkdown({ traceRequired: trace }), run: () => ({ code: 124, stdout: lines, stderr: '' }) });
  assert.ok(isDeny(await decide(preToolUse('bash', { command: 'git push' }), ctx)));
});

const alive = (pid) => {
  try {
    process.kill(pid, 0);
    return true;
  } catch {
    return false;
  }
};

async function waitUntilGone(pid, ms) {
  const until = Date.now() + ms;
  while (alive(pid) && Date.now() < until) await new Promise((resolve) => setTimeout(resolve, 50));
  return !alive(pid);
}

async function sleepingTree(dir) {
  await writeFile(join(dir, 'grandchild.mjs'), `import { writeFileSync } from 'node:fs';\nwriteFileSync(${JSON.stringify(join(dir, 'pid'))}, String(process.pid));\nsetTimeout(() => {}, 12000);\n`);
  await writeFile(join(dir, 'parent.mjs'), `import { spawn } from 'node:child_process';\nspawn(process.execPath, [${JSON.stringify(join(dir, 'grandchild.mjs'))}], { stdio: 'inherit' });\nsetTimeout(() => {}, 12000);\n`);
  return `node "${join(dir, 'parent.mjs').replace(/\\/g, '/')}"`;
}

async function pidWritten(dir) {
  const until = Date.now() + 3000;
  while (Date.now() < until) {
    const text = await readFile(join(dir, 'pid'), 'utf8').catch(() => '');
    if (text) return Number(text);
    await new Promise((resolve) => setTimeout(resolve, 50));
  }
  throw new Error('the grandchild never started');
}

test('[SW-FR-HOOK-4] a trace command past the limit gives {} and its whole process tree is killed', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'sw-tree-'));
  try {
    const command = await sleepingTree(dir);
    const { ctx } = makeCtx({
      profile: profileMarkdown({ traceRequired: command }),
      run: (args) => runCommand({ command: args.command, cwd: dir, timeoutMs: 1500 }),
    });
    const answer = await decide(preToolUse('bash', { command: 'git push' }), ctx);
    assert.deepEqual(answer, {});
    const pid = await pidWritten(dir);
    assert.equal(await waitUntilGone(pid, 3000), true, `grandchild ${pid} is still running`);
  } finally {
    await rm(dir, { recursive: true, force: true, maxRetries: 10, retryDelay: 300 }).catch(() => {});
  }
});

test('[SW-FM-1] the command exits by itself with {} within five seconds when the trace command sleeps', async () => {
  const root = await mkdtemp(join(tmpdir(), 'sw-cli-'));
  try {
    const home = join(root, 'home');
    const repo = join(root, 'widgets');
    const docs = join(root, 'docs');
    await mkdir(join(home, '.story-workflow'), { recursive: true });
    await mkdir(repo, { recursive: true });
    await mkdir(join(docs, 'workflow', 'profiles'), { recursive: true });
    const command = await sleepingTree(root);
    await writeFile(join(home, '.story-workflow', 'config.json'), JSON.stringify({ docsRepoPath: docs }));
    await writeFile(join(home, '.story-workflow', 'active.json'), JSON.stringify({ workItem: '1', repos: [repo], since: '2026-01-02T00:00:00.000Z' }));
    await writeFile(join(docs, 'workflow', 'profiles', 'widgets.md'), profileMarkdown({ traceRequired: command }));
    const input = JSON.stringify(preToolUse('bash', { command: 'git push' }, repo));
    const started = Date.now();
    const result = spawnSync(process.execPath, [fileURLToPath(new URL('./no-push-while-red.mjs', import.meta.url))], {
      input, encoding: 'utf8', env: { ...process.env, HOME: home, USERPROFILE: home }, timeout: 9000,
    });
    const elapsed = Date.now() - started;
    assert.equal(result.stdout.trim(), '{}');
    assert.equal(result.status, 0);
    assert.ok(elapsed < 5000, `the hook took ${elapsed} ms`);
    const pid = await pidWritten(root);
    assert.equal(await waitUntilGone(pid, 3000), true, `grandchild ${pid} is still running`);
  } finally {
    await rm(root, { recursive: true, force: true, maxRetries: 10, retryDelay: 300 }).catch(() => {});
  }
});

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
