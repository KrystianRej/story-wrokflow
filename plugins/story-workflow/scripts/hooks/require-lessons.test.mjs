import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, writeFile, readFile, readdir, rm, utimes } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { decide } from './require-lessons.mjs';
import { subagentStop } from '../test-support/hook-ctx.mjs';

// Payload (hooks reference, subagentStop, camelCase): { sessionId, timestamp, cwd, transcriptPath, agentId, agentType,
// agentName, response, stopReason }. Block output: { decision: 'block', reason }. The hook remembers a block per agentId
// on disk under ~/.story-workflow, so these tests use a real temporary home and the real file system.
let root;
let home;
let repo;
before(async () => {
  root = await mkdtemp(join(tmpdir(), 'sw-lessons-'));
  home = join(root, 'home');
  repo = join(root, 'repo');
  await mkdir(join(home, '.story-workflow'), { recursive: true });
  await mkdir(join(repo, 'src'), { recursive: true });
  await writeFile(
    join(home, '.story-workflow', 'active.json'),
    JSON.stringify({ workItem: '1234', repos: [repo], since: '2026-01-02T00:00:00.000Z' }),
  );
});
after(async () => { await rm(root, { recursive: true, force: true }); });

const ctxFor = (cwd) => ({
  home,
  cwd,
  readFile: (p) => readFile(p, 'utf8'),
  exists: (p) => existsSync(p),
  run: async () => ({ code: 0, stdout: '', stderr: '' }),
  now: () => new Date('2026-01-02T03:04:05.000Z'),
});
const inside = () => join(repo, 'src');

test('[SW-FR-HOOK-6] blocks the first stop of a subagent whose last message has no Lessons line', async () => {
  const result = await decide(subagentStop('Status: DONE\nFiles: a.ts', { agentId: 'a-first', cwd: inside() }), ctxFor(inside()));
  assert.equal(result.decision, 'block');
  assert.match(result.reason, /Lessons:/);
});

test('[SW-FR-HOOK-6] lets the same subagent stop on its next try', async () => {
  const input = subagentStop('Status: DONE', { agentId: 'a-twice', cwd: inside() });
  const first = await decide(input, ctxFor(inside()));
  assert.equal(first.decision, 'block');
  assert.deepEqual(await decide(input, ctxFor(inside())), {});
});

test('[SW-FR-HOOK-6] a block is remembered per subagent: another subagent is still blocked once after the first one passed', async () => {
  const one = subagentStop('no lessons', { agentId: 'a-one', cwd: inside() });
  assert.equal((await decide(one, ctxFor(inside()))).decision, 'block');
  assert.deepEqual(await decide(one, ctxFor(inside())), {});
  const other = await decide(subagentStop('no lessons', { agentId: 'a-two', cwd: inside() }), ctxFor(inside()));
  assert.equal(other.decision, 'block');
  assert.match(other.reason, /Lessons:/);
});

test('[SW-FR-HOOK-6] lets a message through that has a Lessons line, including Lessons: none', async () => {
  assert.deepEqual(await decide(subagentStop('Status: DONE\n\nLessons: none', { agentId: 'a-ok', cwd: inside() }), ctxFor(inside())), {});
  const withText = 'Status: DONE\nLessons: a stale fixture; regenerate it; test-first skill\n';
  assert.deepEqual(await decide(subagentStop(withText, { agentId: 'a-ok2', cwd: inside() }), ctxFor(inside())), {});
});

test('[SW-FR-HOOK-6] does not count Lessons: in the middle of a line as a Lessons line', async () => {
  const result = await decide(subagentStop('Status: DONE, see the Lessons: below', { agentId: 'a-mid', cwd: inside() }), ctxFor(inside()));
  assert.equal(result.decision, 'block');
  assert.match(result.reason, /Lessons:/);
});

test('[SW-FR-HOOK-6] a stop without an agentId gives {} and leaves no marker', async () => {
  const { agentId, ...noAgent } = subagentStop('Status: DONE', { cwd: inside() });
  assert.deepEqual(await decide(noAgent, ctxFor(inside())), {});
  const markers = await readdir(join(home, '.story-workflow', 'lessons-blocked')).catch(() => []);
  assert.ok(!markers.includes('unknown') && !markers.includes('s1'), `markers: ${markers.join(', ')}`);
});

test('[SW-FR-HOOK-6] the block is keyed on agentId only: the same agent in another session still passes', async () => {
  const first = subagentStop('no lessons', { agentId: 'a-key', cwd: inside() });
  assert.equal((await decide(first, ctxFor(inside()))).decision, 'block');
  assert.deepEqual(await decide({ ...first, sessionId: 'another-session' }, ctxFor(inside())), {});
  const other = await decide({ ...subagentStop('no lessons', { agentId: 'a-key-2', cwd: inside() }), sessionId: 's1' }, ctxFor(inside()));
  assert.equal(other.decision, 'block');
});

test('[SW-FR-HOOK-6] markers older than a day are deleted, newer ones stay', async () => {
  const dir = join(home, '.story-workflow', 'lessons-blocked');
  await mkdir(dir, { recursive: true });
  await writeFile(join(dir, 'old-marker'), 'x');
  await writeFile(join(dir, 'fresh-marker'), 'x');
  await utimes(join(dir, 'old-marker'), new Date('2026-01-01T00:00:00.000Z'), new Date('2026-01-01T00:00:00.000Z'));
  await utimes(join(dir, 'fresh-marker'), new Date('2026-01-02T02:00:00.000Z'), new Date('2026-01-02T02:00:00.000Z'));
  await decide(subagentStop('no lessons', { agentId: 'a-clean', cwd: inside() }), ctxFor(inside()));
  const left = await readdir(dir);
  assert.ok(!left.includes('old-marker'), `left: ${left.join(', ')}`);
  assert.ok(left.includes('fresh-marker'), `left: ${left.join(', ')}`);
});

test('[SW-FR-HOOK-6] does not block the stop of a subagent started outside the active repos', async () => {
  const outside = join(root, 'elsewhere');
  await mkdir(outside, { recursive: true });
  assert.deepEqual(await decide(subagentStop('Status: DONE', { agentId: 'a-out', cwd: outside }), ctxFor(outside)), {});
});
