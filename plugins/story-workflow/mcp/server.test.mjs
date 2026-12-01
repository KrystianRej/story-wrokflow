import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, writeFile, readFile, readdir, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { handle, createTools } from './server.mjs';
import { fileURLToPath } from 'node:url';
import { parseLedger, validateLine } from '../scripts/lib/ledger.mjs';
import { parseState } from '../scripts/lib/state.mjs';

// JSON-RPC 2.0 over MCP. Shapes assumed (see the report):
//   tool table entry: { description, inputSchema, handler(args) -> any JSON value }
//   tools/call success: { content: [{ type: 'text', text: JSON.stringify(value) }] }
//   tools/call error:   { isError: true, content: [{ type: 'text', text: <message> }] }
//   createTools({ home, pluginRoot, now }): templates are read from <pluginRoot>/templates,
//   the config from <home>/.story-workflow/config.json, and the time comes from now().
const init = { jsonrpc: '2.0', id: 1, method: 'initialize', params: { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'test', version: '0' } } };
const rpc = (id, method, params) => ({ jsonrpc: '2.0', id, method, params });

const echoSchema = { type: 'object', properties: { text: { type: 'string' }, n: { type: 'number' } }, required: ['text'] };
function fakeTools() {
  const calls = [];
  const tools = {
    echo: { description: 'Echo a text', inputSchema: echoSchema, handler: async (args) => { calls.push(args); return { echoed: args.text }; } },
    boom: { description: 'Always throws', inputSchema: { type: 'object', properties: {} }, handler: async () => { throw new Error('kaboom happened'); } },
  };
  return { tools, calls };
}
const textOf = (response) => response.result.content[0].text;

test('[SW-FR-MCP-1] initialize answers with the server name, a version and the tools capability', async () => {
  const response = await handle(init, fakeTools().tools);
  assert.equal(response.jsonrpc, '2.0');
  assert.equal(response.id, 1);
  assert.equal(response.result.serverInfo.name, 'story-tools');
  assert.equal(typeof response.result.serverInfo.version, 'string');
  assert.notEqual(response.result.serverInfo.version, '');
  assert.equal(typeof response.result.capabilities.tools, 'object');
  assert.notEqual(response.result.capabilities.tools, null);
  assert.equal(typeof response.result.protocolVersion, 'string');
});

test('[SW-FR-MCP-1] a notification gets no response', async () => {
  assert.equal(await handle({ jsonrpc: '2.0', method: 'notifications/initialized' }, fakeTools().tools), null);
});

test('[SW-FR-MCP-2] tools/list lists each tool of the table with its name, description and input schema', async () => {
  const response = await handle(rpc(2, 'tools/list', {}), fakeTools().tools);
  assert.equal(response.id, 2);
  assert.deepEqual(response.result.tools, [
    { name: 'echo', description: 'Echo a text', inputSchema: echoSchema },
    { name: 'boom', description: 'Always throws', inputSchema: { type: 'object', properties: {} } },
  ]);
});

test('[SW-FR-MCP-3] tools/call with an unknown tool answers an error result that names the tool, and the server keeps running', async () => {
  const { tools } = fakeTools();
  const response = await handle(rpc(3, 'tools/call', { name: 'nope', arguments: {} }), tools);
  assert.equal(response.id, 3);
  assert.equal(response.result.isError, true);
  assert.match(textOf(response), /nope/);
  const next = await handle(rpc(4, 'tools/call', { name: 'echo', arguments: { text: 'hi' } }), tools);
  assert.equal(next.result.isError ?? false, false);
  assert.deepEqual(JSON.parse(textOf(next)), { echoed: 'hi' });
});

test('[SW-FR-MCP-3] tools/call with a missing required input answers an error result that names the field and does not run the tool', async () => {
  const { tools, calls } = fakeTools();
  const response = await handle(rpc(5, 'tools/call', { name: 'echo', arguments: {} }), tools);
  assert.equal(response.result.isError, true);
  assert.match(textOf(response), /text/);
  assert.deepEqual(calls, []);
});

test('[SW-FR-MCP-3] tools/call with an input of the wrong type answers an error result that names the field', async () => {
  const { tools, calls } = fakeTools();
  const response = await handle(rpc(6, 'tools/call', { name: 'echo', arguments: { text: 'ok', n: 'seven' } }), tools);
  assert.equal(response.result.isError, true);
  assert.match(textOf(response), /\bn\b/);
  assert.deepEqual(calls, []);
});

test('[SW-FM-3] a tool that throws gets an error result with its message, and later calls are served', async () => {
  const { tools } = fakeTools();
  const failed = await handle(rpc(7, 'tools/call', { name: 'boom', arguments: {} }), tools);
  assert.equal(failed.id, 7);
  assert.equal(failed.result.isError, true);
  assert.match(textOf(failed), /kaboom happened/);
  const later = await handle(rpc(8, 'tools/call', { name: 'echo', arguments: { text: 'still here' } }), tools);
  assert.deepEqual(JSON.parse(textOf(later)), { echoed: 'still here' });
});

// Real tools over a temporary home, plugin folder, work root and repo.
let root;
let env;
const templateNames = ['state', 'ledger', 'now', 'plan', 'changes', 'questions'];
const read = (path) => readFile(path, 'utf8').catch(() => null);
const put = async (path, text) => { await mkdir(dirname(path), { recursive: true }); await writeFile(path, text); };

before(async () => {
  root = await mkdtemp(join(tmpdir(), 'sw-mcp-'));
  const home = join(root, 'home');
  const pluginRoot = join(root, 'plugin');
  const repo = join(root, 'repo');
  await mkdir(join(home, '.story-workflow'), { recursive: true });
  await mkdir(join(pluginRoot, 'templates'), { recursive: true });
  await mkdir(repo, { recursive: true });
  await writeFile(join(repo, 'README.md'), 'repo file\n');
  await writeFile(join(home, '.story-workflow', 'config.json'), JSON.stringify({ docsRepoPath: join(root, 'docs'), workRoot: join(root, 'work') }));
  for (const name of templateNames) await writeFile(join(pluginRoot, 'templates', `${name}.md`), `TEMPLATE-${name}\n`);
  env = { home, pluginRoot, repo, work: join(root, 'work'), now: () => new Date('2026-01-02T03:04:05.000Z') };
});
after(async () => { await rm(root, { recursive: true, force: true }); });

const realTools = () => createTools({ home: env.home, pluginRoot: env.pluginRoot, now: env.now });
let nextId = 100;
const call = (tools, name, args) => handle(rpc(nextId++, 'tools/call', { name, arguments: args }), tools);
const has = (text, key, value) => new RegExp(`(^|\\n|· )${key}: ${value}(\\n|$| ·)`).test(text);

test('[SW-FR-MCP-2] tools/list of the real table lists the eleven tools of CONTRACTS section 10, each with an object input schema', async () => {
  const response = await handle(rpc(9, 'tools/list', {}), realTools());
  const names = response.result.tools.map((t) => t.name).sort();
  assert.deepEqual(names, [
    'config_read', 'ledger_append', 'plugins_list', 'profile_check', 'row_check', 'run_repo_command',
    'state_read', 'state_write', 'step_check', 'work_finish', 'work_start',
  ]);
  for (const tool of response.result.tools) {
    assert.equal(tool.inputSchema?.type, 'object', `${tool.name} has an object input schema`);
    assert.equal(typeof tool.description, 'string');
    assert.notEqual(tool.description, '');
  }
  const required = (name) => response.result.tools.find((t) => t.name === name)?.inputSchema?.required ?? [];
  for (const name of ['profile_check', 'run_repo_command', 'row_check']) {
    assert.ok(required(name).includes('repoPath'), `${name} requires repoPath`);
  }
  assert.deepEqual([...required('work_start')].sort(), ['repos', 'workItem']);
});

test('[SW-FR-MCP-4] work_start creates the working folder from the templates and writes active.json', async () => {
  const response = await call(realTools(), 'work_start', { workItem: '1234', repos: [env.repo] });
  assert.equal(response.result.isError ?? false, false, JSON.stringify(response.result));
  for (const name of templateNames) {
    const text = await read(join(env.work, '1234', `${name}.md`));
    assert.ok(text?.includes(`TEMPLATE-${name}`), `${name}.md was created from its template, got ${JSON.stringify(text)}`);
  }
  const active = JSON.parse((await read(join(env.home, '.story-workflow', 'active.json'))) ?? 'null');
  assert.deepEqual(active, { workItem: '1234', repos: [env.repo], since: '2026-01-02T03:04:05.000Z' });
});

test('[SW-FR-MCP-4] work_start does not overwrite a file that already exists, and still creates the others', async () => {
  await mkdir(join(env.work, '5678'), { recursive: true });
  await put(join(env.work, '5678', 'state.md'), 'KEEP ME\n');
  await call(realTools(), 'work_start', { workItem: '5678', repos: [env.repo] });
  assert.equal(await read(join(env.work, '5678', 'state.md')), 'KEEP ME\n');
  assert.ok((await read(join(env.work, '5678', 'ledger.md')))?.includes('TEMPLATE-ledger'));
});

test('[SW-FR-MCP-4] running work_start twice keeps the edits made after the first run', async () => {
  await call(realTools(), 'work_start', { workItem: '9012', repos: [env.repo] });
  assert.ok((await read(join(env.work, '9012', 'plan.md')))?.includes('TEMPLATE-plan'), 'the first run created plan.md');
  await put(join(env.work, '9012', 'plan.md'), 'edited plan\n');
  await call(realTools(), 'work_start', { workItem: '9012', repos: [env.repo] });
  assert.equal(await read(join(env.work, '9012', 'plan.md')), 'edited plan\n');
});

test('[SW-FR-STATE-2] state_write refuses a write that drops a listed part and leaves state.md unchanged', async () => {
  await call(realTools(), 'work_start', { workItem: '2001', repos: [env.repo] });
  const original = 'step: build\nparts: rows, plan, review\nrepos: widgets=C:\\x\n';
  await put(join(env.work, '2001', 'state.md'), original);
  const response = await call(realTools(), 'state_write', { workItem: '2001', changes: { parts: 'rows, plan' } });
  assert.equal(response.result.isError, true);
  assert.match(textOf(response), /review/);
  assert.equal(await read(join(env.work, '2001', 'state.md')), original);
});

test('[SW-FR-STATE-2] state_write merges a change that only adds a part and keeps the other keys', async () => {
  await call(realTools(), 'work_start', { workItem: '2002', repos: [env.repo] });
  await put(join(env.work, '2002', 'state.md'), 'step: build\nparts: rows, plan, review\nrepos: widgets=C:\\x\n');
  const response = await call(realTools(), 'state_write', { workItem: '2002', changes: { parts: 'rows, plan, review, adr', step: 'prove' } });
  assert.equal(response.result.isError ?? false, false, JSON.stringify(response.result));
  const text = await read(join(env.work, '2002', 'state.md'));
  assert.ok(has(text ?? '', 'step', 'prove'), text);
  assert.ok(has(text ?? '', 'parts', 'rows, plan, review, adr'), text);
  assert.ok(has(text ?? '', 'repos', 'widgets=C:\\\\x'), text);
});

test('[SW-FR-MCP-5] ledger_append appends a valid line after the existing ones', async () => {
  await call(realTools(), 'work_start', { workItem: '3001', repos: [env.repo] });
  await put(join(env.work, '3001', 'ledger.md'), 'existing note\n');
  const line = 'rule-row: FR-LOGIN-1 · widgets';
  const response = await call(realTools(), 'ledger_append', { workItem: '3001', line });
  assert.equal(response.result.isError ?? false, false, JSON.stringify(response.result));
  const lines = ((await read(join(env.work, '3001', 'ledger.md'))) ?? '').split('\n');
  assert.deepEqual(lines.filter((l) => l !== ''), ['existing note', line]);
});

test('[SW-FR-MCP-5] ledger_append does not append a line that validateLine rejects and returns the message', async () => {
  await call(realTools(), 'work_start', { workItem: '3002', repos: [env.repo] });
  await put(join(env.work, '3002', 'ledger.md'), 'existing note\n');
  const line = 'red: FR-LOGIN-1 · only three · fields';
  const response = await call(realTools(), 'ledger_append', { workItem: '3002', line });
  assert.equal(response.result.isError, true);
  assert.ok(textOf(response).includes(validateLine(line)), textOf(response));
  assert.match(textOf(response), /red/);
  assert.equal(await read(join(env.work, '3002', 'ledger.md')), 'existing note\n');
});

const REAL_PLUGIN = join(dirname(fileURLToPath(import.meta.url)), '..');
const withRealTemplates = () => createTools({ home: env.home, pluginRoot: REAL_PLUGIN, now: env.now });
const readActiveFile = async () => JSON.parse((await read(join(env.home, '.story-workflow', 'active.json'))) ?? 'null');
const call2 = async (name, args) => {
  const response = await call(withRealTemplates(), name, args);
  return { isError: response.result.isError ?? false, text: textOf(response) };
};

test('[SW-FR-MCP-8] work_start fills work-item and repos of the new state.md, naming each repo by its folder', async () => {
  const alpha = join(root, 'repos', 'alpha');
  const beta = join(root, 'repos', 'beta');
  const response = await call2('work_start', { workItem: '7001', repos: [alpha, beta] });
  assert.equal(response.isError, false, response.text);
  const state = parseState((await read(join(env.work, '7001', 'state.md'))) ?? '');
  assert.equal(state['work-item'], '7001');
  assert.equal(state.repos, `alpha=${alpha}, beta=${beta}`);
  assert.equal(state.step, 'understand');
  assert.equal(state.hotfix, 'no');
});

test('[SW-FR-MCP-8] a second work_start for the same item writes active.json with the union of the repos given and the repos in state.md', async () => {
  const alpha = join(root, 'repos', 'alpha');
  const gamma = join(root, 'repos', 'gamma');
  await call2('work_start', { workItem: '7002', repos: [alpha] });
  await call2('work_start', { workItem: '7002', repos: [gamma] });
  const active = await readActiveFile();
  assert.equal(active.workItem, '7002');
  assert.deepEqual([...active.repos].sort(), [alpha, gamma].sort());
  const state = parseState((await read(join(env.work, '7002', 'state.md'))) ?? '');
  assert.equal(state.repos, `alpha=${alpha}`, 'the existing state.md is not rewritten');
});

test('[SW-FR-MCP-8] a second work_start with the same repo does not list it twice', async () => {
  const alpha = join(root, 'repos', 'alpha');
  await call2('work_start', { workItem: '7003', repos: [alpha] });
  await call2('work_start', { workItem: '7003', repos: [alpha] });
  assert.deepEqual((await readActiveFile()).repos, [alpha]);
});

test('[SW-FR-SHIP-2] work_start with the real templates, then the Understand writes, passes step_check understand', async () => {
  const alpha = join(root, 'repos', 'alpha');
  await call2('work_start', { workItem: '7004', repos: [alpha] });
  const written = await call2('state_write', { workItem: '7004', changes: { parts: 'rows, plan' } });
  assert.equal(written.isError, false, written.text);
  const checked = await call2('step_check', { workItem: '7004', step: 'understand' });
  assert.equal(checked.isError, false, checked.text);
  assert.deepEqual(JSON.parse(checked.text), { ok: true, problems: [], lockViolations: [] });
});

test('[SW-FR-SHIP-2] the shipped state template holds no placeholder and the shipped ledger template parses to no entry', async () => {
  const state = parseState(await readFile(join(REAL_PLUGIN, 'templates', 'state.md'), 'utf8'));
  assert.ok(Object.keys(state).length >= 8, `keys: ${Object.keys(state)}`);
  for (const [key, value] of Object.entries(state)) assert.ok(!value.includes('<'), `${key}: ${value}`);
  const ledger = parseLedger(await readFile(join(REAL_PLUGIN, 'templates', 'ledger.md'), 'utf8'));
  assert.deepEqual(ledger, { red: [], green: [], unlocks: [], approval: [], ruleRow: [], ruling: [], lesson: [] });
});

test('[SW-FR-STEP-6] step_check lists the five steps in its input schema and refuses another name', async () => {
  const listed = await handle(rpc(11, 'tools/list', {}), realTools());
  const schema = listed.result.tools.find((t) => t.name === 'step_check').inputSchema;
  assert.deepEqual(schema.properties.step.enum, ['understand', 'requirements', 'build', 'prove', 'ship']);
  await call2('work_start', { workItem: '7005', repos: [join(root, 'repos', 'alpha')] });
  const refused = await call2('step_check', { workItem: '7005', step: 'deploy' });
  assert.equal(refused.isError, true);
  assert.match(refused.text, /step/);
});

test('[SW-FM-4] the tools write only the working folder and ~/.story-workflow, never the repo', async () => {
  const before = (await readdir(env.repo)).sort();
  const tools = realTools();
  await call(tools, 'work_start', { workItem: '4001', repos: [env.repo] });
  await call(tools, 'state_write', { workItem: '4001', changes: { step: 'understand' } });
  await call(tools, 'ledger_append', { workItem: '4001', line: 'rule-row: FR-A-1 · widgets' });
  await call(tools, 'work_finish', { workItem: '4001' });
  assert.deepEqual((await readdir(env.repo)).sort(), before);
  assert.deepEqual((await readdir(env.home)).sort(), ['.story-workflow']);
  assert.ok((await read(join(env.work, '4001', 'state.md')))?.includes('TEMPLATE-state') || (await read(join(env.work, '4001', 'state.md')))?.includes('step: understand'), 'the working folder was written');
  const top = (await readdir(root)).sort();
  assert.deepEqual(top.filter((n) => !['home', 'plugin', 'repo', 'work'].includes(n)), [], `unexpected folders in the temp root: ${top}`);
});
