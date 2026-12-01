import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { runCommand } from '../lib/run.mjs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { decide as noEnv } from './no-env-reads.mjs';
import { decide as noPush } from './no-push-while-red.mjs';
import { decide as lessons } from './require-lessons.mjs';
import { decide as smells } from './test-smells.mjs';
import { makeCtx, preToolUse, subagentStop, profileMarkdown, REPO } from '../test-support/hook-ctx.mjs';

// Payloads: camelCase preToolUse { sessionId, timestamp, cwd, toolName, toolArgs } and subagentStop
// { sessionId, timestamp, cwd, transcriptPath, agentId, agentType, agentName, response, stopReason }.
const ONLY = 'only';
const failingRun = () => ({ code: 1, stdout: 'trace failed', stderr: '' });
const profile = profileMarkdown({ traceRequired: 'npm run trace:required' });

// Each hook with one input it would deny or block in an active repo.
const hooks = [
  ['no-env-reads', noEnv, (cwd) => preToolUse('view', { path: `${REPO}\\.env` }, cwd), { profile }],
  ['no-push-while-red', noPush, (cwd) => preToolUse('bash', { command: 'git push' }, cwd), { profile, run: failingRun }],
  ['require-lessons', lessons, (cwd) => subagentStop('Status: DONE', { agentId: 'h-1', cwd }), { profile }],
  ['test-smells', smells, (cwd) => preToolUse('create', { path: `${REPO}\\src\\a.test.ts`, file_text: `it.${ONLY}('a', () => {});` }, cwd), { profile }],
];

for (const [name, decide, input, options] of hooks) {
  test(`[SW-FR-HOOK-1] ${name} returns {} when active.json is missing`, async () => {
    const { ctx } = makeCtx({ ...options, active: false });
    assert.deepEqual(await decide(input(ctx.cwd), ctx), {});
  });

  test(`[SW-FR-HOOK-1] ${name} returns {} when the working folder is outside the active repos`, async () => {
    const cwd = 'D:\\other\\project\\src';
    const { ctx } = makeCtx({ ...options, cwd });
    assert.deepEqual(await decide(input(cwd), ctx), {});
  });

  test(`[SW-FR-HOOK-1] ${name} returns {} when active.json is not valid JSON`, async () => {
    const { ctx } = makeCtx({ ...options, files: { 'C:\\Users\\dev\\.story-workflow\\active.json': '{ "repos": [' } });
    assert.deepEqual(await decide(input(ctx.cwd), ctx), {});
  });

  test(`[SW-FR-HOOK-2] ${name} returns {} when its input is not an object`, async () => {
    const { ctx } = makeCtx(options);
    assert.deepEqual(await decide('not json at all', ctx), {});
    assert.deepEqual(await decide(null, ctx), {});
  });

  test(`[SW-FR-HOOK-2] ${name} returns {} when reading a file throws an unexpected error`, async () => {
    const { ctx } = makeCtx(options);
    const broken = { ...ctx, readFile: () => { throw new Error('EACCES: permission denied'); } };
    assert.deepEqual(await decide(input(ctx.cwd), broken), {});
  });
}

const scripts = ['no-env-reads', 'no-push-while-red', 'require-lessons', 'test-smells'];
for (const name of scripts) {
  const file = fileURLToPath(new URL(`./${name}.mjs`, import.meta.url));

  test(`[SW-FR-HOOK-2] ${name} command writes {} to stdout and the error to stderr when stdin is not valid JSON`, async () => {
    const home = await mkdtemp(join(tmpdir(), 'sw-hook-'));
    try {
      const result = spawnSync(process.execPath, [file], { input: 'this is { not json', encoding: 'utf8', env: { ...process.env, HOME: home, USERPROFILE: home }, timeout: 10000 });
      assert.equal(result.stdout.trim(), '{}');
      assert.notEqual(result.stderr.trim(), '', 'the error goes to stderr');
    } finally {
      await rm(home, { recursive: true, force: true });
    }
  });

  test(`[SW-FR-HOOK-2] ${name} command writes {} for valid JSON that holds no tool call, with no active work item`, async () => {
    const home = await mkdtemp(join(tmpdir(), 'sw-hook-'));
    try {
      const result = spawnSync(process.execPath, [file], { input: '{}', encoding: 'utf8', env: { ...process.env, HOME: home, USERPROFILE: home }, timeout: 10000 });
      assert.equal(result.stdout.trim(), '{}');
      assert.equal(result.status, 0);
    } finally {
      await rm(home, { recursive: true, force: true });
    }
  });
}

const never = () => new Promise(() => {});

test('[SW-FM-1] every hook returns {} within about five seconds when the file system or the trace command never answers', async () => {
  const started = Date.now();
  const stuckRead = makeCtx({ profile }).ctx;
  stuckRead.readFile = never;
  const stuckRun = makeCtx({ profile, run: never }).ctx;
  const answers = await Promise.all([
    noEnv(preToolUse('view', { path: `${REPO}\\.env` }), stuckRead),
    noPush(preToolUse('bash', { command: 'git push' }), stuckRead),
    lessons(subagentStop('Status: DONE', { agentId: 'fm-1' }), stuckRead),
    smells(preToolUse('create', { path: `${REPO}\\src\\a.test.ts`, file_text: `it.${ONLY}('a', () => {});` }), stuckRead),
    noPush(preToolUse('bash', { command: 'git push' }), stuckRun),
  ]);
  const elapsed = Date.now() - started;
  assert.deepEqual(answers, [{}, {}, {}, {}, {}]);
  assert.ok(elapsed < 5000, `answered in ${elapsed} ms`);
});

test('[SW-FM-1] a hook whose trace command really sleeps past the limit gives {} within five seconds, with the real runCommand', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'sw-fm1-'));
  try {
    const sleeper = join(dir, 'sleeper.mjs').replace(/\\/g, '/');
    await writeFile(sleeper, 'setTimeout(() => {}, 12000);\n');
    const real = makeCtx({
      profile: profileMarkdown({ traceRequired: `node "${sleeper}"` }),
      run: (args) => runCommand({ command: args.command, cwd: dir, timeoutMs: 1000 }),
    }).ctx;
    const started = Date.now();
    const answer = await noPush(preToolUse('bash', { command: 'git push' }), real);
    const elapsed = Date.now() - started;
    assert.deepEqual(answer, {});
    assert.ok(elapsed < 5000, `answered in ${elapsed} ms`);
  } finally {
    await rm(dir, { recursive: true, force: true, maxRetries: 10, retryDelay: 300 }).catch(() => {});
  }
});
