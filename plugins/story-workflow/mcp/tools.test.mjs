import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, writeFile, readFile, access, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join, sep } from 'node:path';
import { handle, createTools } from './server.mjs';

// One behaviour test for each tool of CONTRACTS section 10 that server.test.mjs does not cover.
let root;
let env;
const put = async (path, text) => { await mkdir(dirname(path), { recursive: true }); await writeFile(path, text); };
const exists = (path) => access(path).then(() => true, () => false);
let nextId = 1;
const call = async (name, args) => {
  const tools = createTools({ home: env.home, pluginRoot: env.pluginRoot, now: () => new Date('2026-01-02T03:04:05.000Z') });
  const response = await handle({ jsonrpc: '2.0', id: nextId++, method: 'tools/call', params: { name, arguments: args } }, tools);
  const { content, isError } = response.result;
  return { isError: isError ?? false, text: content[0].text, value: isError ? null : JSON.parse(content[0].text) };
};

before(async () => {
  root = await mkdtemp(join(tmpdir(), 'sw-tools-'));
  env = {
    home: join(root, 'home'),
    pluginRoot: join(root, 'plugin'),
    repo: join(root, 'repo'),
    work: join(root, 'work'),
    docs: join(root, 'docs'),
  };
  await mkdir(join(env.home, '.story-workflow'), { recursive: true });
  await mkdir(env.repo, { recursive: true });
  await put(join(env.home, '.story-workflow', 'config.json'), JSON.stringify({ docsRepoPath: env.docs, workRoot: env.work }));
});
after(async () => { await rm(root, { recursive: true, force: true }); });

test('[SW-FR-MCP-6] config_read returns the config, and the active work item once one is active', async () => {
  const before = await call('config_read', {});
  assert.deepEqual(before.value, { config: { docsRepoPath: env.docs, workRoot: env.work }, active: null });
  const active = { workItem: '31', repos: [env.repo], since: '2026-01-01T00:00:00.000Z' };
  await put(join(env.home, '.story-workflow', 'active.json'), JSON.stringify(active));
  const after = await call('config_read', {});
  assert.deepEqual(after.value.active, active);
  await rm(join(env.home, '.story-workflow', 'active.json'));
});

test('[SW-FR-MCP-6] work_finish removes active.json for its own work item and leaves it for another', async () => {
  const path = join(env.home, '.story-workflow', 'active.json');
  await put(path, JSON.stringify({ workItem: '77', repos: [env.repo], since: '2026-01-01T00:00:00.000Z' }));
  assert.deepEqual((await call('work_finish', { workItem: '88' })).value, { removed: false });
  assert.equal(await exists(path), true);
  assert.deepEqual((await call('work_finish', { workItem: '77' })).value, { removed: true });
  assert.equal(await exists(path), false);
});

test('[SW-FR-MCP-6] state_read returns state.md and ledger.md parsed', async () => {
  await put(join(env.work, '41', 'state.md'), 'step: build\nparts: rows, plan\n');
  await put(join(env.work, '41', 'ledger.md'), 'rule-row: FR-A-1 · widgets\n');
  const { value } = await call('state_read', { workItem: '41' });
  assert.deepEqual(value.state, { step: 'build', parts: 'rows, plan' });
  assert.deepEqual(value.ledger.ruleRow, [{ row: 'FR-A-1', repo: 'widgets' }]);
  assert.deepEqual(value.ledger.red, []);
});

test('[SW-FR-MCP-6] step_check passes a complete understand step and refuses a build step whose rule-row has no red', async () => {
  await put(join(env.work, '51', 'state.md'), `step: understand\nparts: rows\nrepos: widgets=${env.repo}\n`);
  await put(join(env.work, '51', 'ledger.md'), 'rule-row: FR-A-1 · widgets\n');
  const understand = await call('step_check', { workItem: '51', step: 'understand' });
  assert.deepEqual(understand.value, { ok: true, problems: [], lockViolations: [] });
  const build = await call('step_check', { workItem: '51', step: 'build' });
  assert.equal(build.value.ok, false);
  assert.equal(build.value.problems.length, 1);
  assert.match(build.value.problems[0], /FR-A-1/);
});

const profileOf = (name) => join(env.docs, 'workflow', 'profiles', `${name}.md`);
const activate = (repos) => put(join(env.home, '.story-workflow', 'active.json'), JSON.stringify({ workItem: '99', repos, since: '2026-01-01T00:00:00.000Z' }));

test('[SW-FR-MCP-6] profile_check lists the profile entries that match no file in the repo', async () => {
  await activate([env.repo]);
  await put(join(env.repo, 'docs', 'INDEX.md'), '# Index\n');
  await put(profileOf('repo'), [
    '## Requirements', '', '| Key | Value |', '| --- | --- |',
    '| index | `docs/INDEX.md` |', '| row-files | `docs/rows/**/*.md` |', '',
  ].join('\n'));
  const { value } = await call('profile_check', { repoPath: env.repo });
  assert.deepEqual(value.stale.map(({ section, value: entry }) => ({ section, value: entry })), [
    { section: 'Requirements row-files', value: 'docs/rows/**/*.md' },
  ]);
});

test('[SW-FR-MCP-6] run_repo_command runs the command the profile names in the repo and refuses a name the profile lacks', async () => {
  await activate([env.repo]);
  await put(profileOf('repo'), ['## Commands', '', '| Name | Command |', '| --- | --- |', '| test-unit | node -p 6*7 |', ''].join('\n'));
  const ran = await call('run_repo_command', { repoPath: env.repo, name: 'test-unit' });
  assert.equal(ran.value.code, 0);
  assert.equal(ran.value.output.trim(), '42');
  const refused = await call('run_repo_command', { repoPath: env.repo, name: 'deploy' });
  assert.equal(refused.isError, true);
  assert.match(refused.text, /deploy/);
});

test('[SW-FR-MCP-6] row_check reports the findings of checkRows for the file, with the profile prefixes', async () => {
  await activate([env.repo]);
  await put(profileOf('repo'), ['## Requirements', '', '| Key | Value |', '| --- | --- |', '| prefixes | LOGIN |', ''].join('\n'));
  const rows = [
    '# Rows', '', '| ID | Requirement | Source | Proof |', '| --- | --- | --- | --- |',
    '| FR-LOGIN-1 | The page must load. | booking capability | unit |',
    '| FR-LOGIN-2 | The page shall load. | booking capability | unit |', '',
  ].join('\n');
  await put(join(env.repo, 'docs', 'rows.md'), rows);
  const { value } = await call('row_check', { repoPath: env.repo, file: 'docs/rows.md' });
  assert.deepEqual(value.findings.map(({ line, id, check, severity }) => ({ line, id, check, severity })), [
    { line: 5, id: 'FR-LOGIN-1', check: 3, severity: 'error' },
  ]);
});

test('[SW-FR-MCP-7] no tool takes a profilePath input', async () => {
  const listed = await handle({ jsonrpc: '2.0', id: nextId++, method: 'tools/list', params: {} }, createTools({ home: env.home, pluginRoot: env.pluginRoot }));
  for (const tool of listed.result.tools) {
    assert.ok(!('profilePath' in tool.inputSchema.properties), `${tool.name} takes profilePath`);
  }
});

test('[SW-FR-MCP-7] a profilePath the caller adds is ignored: the profile comes from the docs repo folder named after the repo', async () => {
  await activate([env.repo]);
  await put(profileOf('repo'), ['## Commands', '', '| Name | Command |', '| --- | --- |', '| test-unit | node -p 6*7 |', ''].join('\n'));
  const evil = join(root, 'evil.md');
  await put(evil, ['## Commands', '', '| Name | Command |', '| --- | --- |', '| test-unit | node -p 1 |', ''].join('\n'));
  const ran = await call('run_repo_command', { repoPath: env.repo, profilePath: evil, name: 'test-unit' });
  assert.equal(ran.value.output.trim(), '42');
});

for (const tool of ['profile_check', 'run_repo_command', 'row_check']) {
  test(`[SW-FR-MCP-7] ${tool} refuses a repoPath that is not one of the active repos`, async () => {
    await activate([env.repo]);
    const other = join(root, 'other');
    await mkdir(other, { recursive: true });
    await put(profileOf('other'), ['## Commands', '', '| Name | Command |', '| --- | --- |', '| test-unit | node -p 1 |', ''].join('\n'));
    const refused = await call(tool, { repoPath: other, name: 'test-unit', file: 'a.md' });
    assert.equal(refused.isError, true);
    assert.match(refused.text, /repoPath/);
  });

  test(`[SW-FR-MCP-7] ${tool} refuses a call when there is no active work item`, async () => {
    await rm(join(env.home, '.story-workflow', 'active.json'), { force: true });
    const refused = await call(tool, { repoPath: env.repo, name: 'test-unit', file: 'a.md' });
    assert.equal(refused.isError, true);
    assert.match(refused.text, /active/);
  });
}

test('[SW-FR-MCP-7] a repoPath that differs from an active repo only by a trailing separator is accepted', async () => {
  await activate([`${env.repo}${sep}`]);
  await put(profileOf('repo'), ['## Commands', '', '| Name | Command |', '| --- | --- |', '| test-unit | node -p 6*7 |', ''].join('\n'));
  const ran = await call('run_repo_command', { repoPath: env.repo, name: 'test-unit' });
  assert.equal(ran.isError, false, ran.text);
});

test('[SW-FR-MCP-7] row_check refuses a file that resolves outside repoPath', async () => {
  await activate([env.repo]);
  await put(profileOf('repo'), ['## Requirements', '', '| Key | Value |', '| --- | --- |', '| prefixes | LOGIN |', ''].join('\n'));
  await put(join(root, 'outside.md'), '| ID | Requirement | Source | Proof |\n| --- | --- | --- | --- |\n');
  for (const file of ['../outside.md', join(root, 'outside.md'), 'docs/../../outside.md']) {
    const refused = await call('row_check', { repoPath: env.repo, file });
    assert.equal(refused.isError, true, `accepted ${file}`);
    assert.match(refused.text, /outside/);
  }
});

test('[SW-FR-MCP-6] plugins_list returns the folders under ~/.copilot/installed-plugins/ and no files', async () => {
  const base = join(env.home, '.copilot', 'installed-plugins');
  await mkdir(join(base, 'b-plugin'), { recursive: true });
  await mkdir(join(base, 'a-plugin'), { recursive: true });
  await writeFile(join(base, 'notes.txt'), 'not a plugin\n');
  assert.deepEqual((await call('plugins_list', {})).value, { plugins: ['a-plugin', 'b-plugin'] });
  assert.equal(await readFile(join(base, 'notes.txt'), 'utf8'), 'not a plugin\n');
});
