import { constants } from 'node:fs';
import { access, appendFile, copyFile, mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { homedir } from 'node:os';
import { dirname, isAbsolute, join, relative, resolve, sep } from 'node:path';
import { createInterface } from 'node:readline';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { STEPS, checkStep } from '../scripts/check-step.mjs';
import { readActive, readConfig, samePath } from '../scripts/lib/config.mjs';
import { findFiles } from '../scripts/lib/glob.mjs';
import { formatState, parseState } from '../scripts/lib/state.mjs';
import { parseLedger, validateLine } from '../scripts/lib/ledger.mjs';
import { parseProfile, staleEntries } from '../scripts/lib/profile.mjs';
import { runCommand } from '../scripts/lib/run.mjs';
import { loadStepInput } from '../scripts/lib/step-input.mjs';
import { repoPaths } from '../scripts/lock-check.mjs';
import { checkRowFile } from '../scripts/row-check.mjs';

const SERVER_NAME = 'story-tools';
const SERVER_VERSION = '0.1.0';
const DEFAULT_PROTOCOL = '2025-06-18';
const WORK_TEMPLATES = ['state', 'ledger', 'now', 'plan', 'changes', 'questions'];
const OUTPUT_LINES = 200;

const textResult = (text, isError = false) => ({ ...(isError ? { isError: true } : {}), content: [{ type: 'text', text }] });

function typeProblem(name, value, type) {
  const actual = Array.isArray(value) ? 'array' : typeof value;
  const ok = type === 'integer' ? Number.isInteger(value) : type === 'array' ? Array.isArray(value) : type === 'object' ? actual === 'object' && value !== null && !Array.isArray(value) : actual === type;
  return ok ? null : `input "${name}" must be of type ${type}, got ${actual}`;
}

function validateInput(schema, args) {
  for (const name of schema?.required ?? []) {
    if (args[name] === undefined) return `missing required input "${name}"`;
  }
  for (const [name, spec] of Object.entries(schema?.properties ?? {})) {
    if (args[name] === undefined || !spec.type) continue;
    const problem = typeProblem(name, args[name], spec.type);
    if (problem) return problem;
    if (spec.enum && !spec.enum.includes(args[name])) return `input "${name}" must be one of ${spec.enum.join(', ')}`;
    if (spec.type === 'array' && spec.items?.type) {
      const bad = args[name].map((item) => typeProblem(`${name}[]`, item, spec.items.type)).find(Boolean);
      if (bad) return bad;
    }
  }
  return null;
}

async function callTool(tools, params) {
  const tool = Object.hasOwn(tools, params?.name) ? tools[params.name] : null;
  if (!tool) return textResult(`unknown tool: ${params?.name}`, true);
  const args = params.arguments ?? {};
  const problem = validateInput(tool.inputSchema, args);
  if (problem) return textResult(`${params.name}: ${problem}`, true);
  try {
    return textResult(JSON.stringify(await tool.handler(args)));
  } catch (error) {
    return textResult(error?.message ?? String(error), true);
  }
}

export async function handle(message, tools) {
  if (message?.id === undefined || message?.id === null) return null;
  const reply = (result) => ({ jsonrpc: '2.0', id: message.id, result });
  const methods = {
    initialize: () => reply({
      protocolVersion: message.params?.protocolVersion ?? DEFAULT_PROTOCOL,
      capabilities: { tools: {} },
      serverInfo: { name: SERVER_NAME, version: SERVER_VERSION },
    }),
    ping: () => reply({}),
    'tools/list': () => reply({ tools: Object.entries(tools).map(([name, { description, inputSchema }]) => ({ name, description, inputSchema })) }),
    'tools/call': async () => reply(await callTool(tools, message.params)),
  };
  if (!Object.hasOwn(methods, message.method)) {
    return { jsonrpc: '2.0', id: message.id, error: { code: -32601, message: `method not found: ${message.method}` } };
  }
  return methods[message.method]();
}

const str = { type: 'string' };
const object = (properties, required = []) => ({ type: 'object', properties, required });
const splitList = (value) => String(value ?? '').split(',').map((part) => part.trim()).filter(Boolean);
const lastLines = (text) => text.split(/\r?\n/).slice(-OUTPUT_LINES).join('\n');
const nodeRead = (path) => readFile(path, 'utf8');
const folderName = (path) => String(path).replace(/[\\/]+$/, '').split(/[\\/]/).pop();

function setStateKey(text, key, value) {
  const pair = new RegExp(`(^|\\n|· )${key}:([^\\n·]*)`);
  if (!pair.test(text)) return `${text}${text === '' || text.endsWith('\n') ? '' : '\n'}${key}: ${value}\n`;
  return text.replace(pair, (_, before, rest) => `${before}${key}: ${value}${/\s$/.test(rest) ? ' ' : ''}`);
}

function unionOfPaths(given, known) {
  const union = [];
  for (const path of [...given, ...known]) if (!union.some((kept) => samePath(kept, path))) union.push(path);
  return union;
}

export function createTools({ home, pluginRoot, now = () => new Date() }) {
  const swHome = join(home, '.story-workflow');
  const activePath = join(swHome, 'active.json');

  async function workFolder(workItem) {
    if (!/^[\w.-]+$/.test(workItem) || workItem.startsWith('.')) throw new Error(`"${workItem}" is not a valid work item id`);
    const { workRoot } = await readConfig({ home, readFile: nodeRead });
    return join(workRoot, workItem);
  }

  async function readWorkFile(workItem, name) {
    try {
      return await readFile(join(await workFolder(workItem), name), 'utf8');
    } catch (error) {
      if (error.code === 'ENOENT') throw new Error(`work item ${workItem} has no ${name}; run work_start first`);
      throw error;
    }
  }

  async function activeRepoProfile(repoPath) {
    const active = await readActive({ home, readFile: nodeRead });
    if (!active) throw new Error('there is no active work item: run work_start first');
    if (!active.repos.some((repo) => samePath(repo, repoPath))) throw new Error(`repoPath ${repoPath} is not one of the active work item's repos`);
    const { docsRepoPath } = await readConfig({ home, readFile: nodeRead });
    if (!docsRepoPath) throw new Error('config.json has no docsRepoPath');
    return join(docsRepoPath, 'workflow', 'profiles', `${folderName(repoPath)}.md`);
  }

  async function profileCommand({ profilePath, name }) {
    const commands = parseProfile(await readFile(profilePath, 'utf8')).commands;
    if (!Object.hasOwn(commands, name)) throw new Error(`the profile has no command named "${name}" (it has: ${Object.keys(commands).join(', ') || 'none'})`);
    return commands[name];
  }

  return {
    config_read: {
      description: 'Read the story-workflow config and the active work item.',
      inputSchema: object({}),
      handler: async () => ({
        config: await readConfig({ home, readFile: nodeRead }),
        active: await readActive({ home, readFile: nodeRead }),
      }),
    },
    work_start: {
      description: 'Create the working folder of a work item from the templates and mark the work item active.',
      inputSchema: object({ workItem: str, repos: { type: 'array', items: str } }, ['workItem', 'repos']),
      handler: async ({ workItem, repos }) => {
        const folder = await workFolder(workItem);
        await mkdir(folder, { recursive: true });
        const created = [];
        for (const name of WORK_TEMPLATES) {
          const target = join(folder, `${name}.md`);
          try {
            await copyFile(join(pluginRoot, 'templates', `${name}.md`), target, constants.COPYFILE_EXCL);
            created.push(`${name}.md`);
          } catch (error) {
            if (error.code !== 'EEXIST' && error.code !== 'ENOENT') throw error;
          }
        }
        const statePath = join(folder, 'state.md');
        if (created.includes('state.md')) {
          const named = repos.map((path) => `${folderName(path)}=${path}`).join(', ');
          await writeFile(statePath, setStateKey(setStateKey(await readFile(statePath, 'utf8'), 'work-item', workItem), 'repos', named));
        }
        const inState = Object.values(repoPaths(parseState(await readFile(statePath, 'utf8').catch(() => ''))));
        await mkdir(swHome, { recursive: true });
        const active = { workItem, repos: unionOfPaths(repos, inState), since: now().toISOString() };
        await writeFile(activePath, `${JSON.stringify(active, null, 2)}\n`);
        return { folder, created, active };
      },
    },
    work_finish: {
      description: 'Remove active.json when it names this work item.',
      inputSchema: object({ workItem: str }, ['workItem']),
      handler: async ({ workItem }) => {
        const active = await readActive({ home, readFile: nodeRead });
        if (active?.workItem !== workItem) return { removed: false };
        await rm(activePath, { force: true });
        return { removed: true };
      },
    },
    state_read: {
      description: 'Read state.md and ledger.md of a work item, parsed.',
      inputSchema: object({ workItem: str }, ['workItem']),
      handler: async ({ workItem }) => ({
        state: parseState(await readWorkFile(workItem, 'state.md')),
        ledger: parseLedger(await readWorkFile(workItem, 'ledger.md')),
      }),
    },
    state_write: {
      description: 'Merge changes (key to value) into state.md. A change that drops a part from the parts key is refused.',
      inputSchema: object({ workItem: str, changes: { type: 'object' } }, ['workItem', 'changes']),
      handler: async ({ workItem, changes }) => {
        const state = parseState(await readWorkFile(workItem, 'state.md'));
        if (changes.parts !== undefined) {
          const kept = splitList(changes.parts);
          const dropped = splitList(state.parts).filter((part) => !kept.includes(part));
          if (dropped.length) throw new Error(`parts can be added, never removed: this change drops ${dropped.join(', ')}`);
        }
        const merged = { ...state, ...Object.fromEntries(Object.entries(changes).map(([key, value]) => [key, String(value)])) };
        await writeFile(join(await workFolder(workItem), 'state.md'), formatState(merged));
        return { state: merged };
      },
    },
    ledger_append: {
      description: 'Append one line to ledger.md after checking it with validateLine.',
      inputSchema: object({ workItem: str, line: str }, ['workItem', 'line']),
      handler: async ({ workItem, line }) => {
        if (/[\r\n]/.test(line)) throw new Error('a ledger line holds one line of text');
        const message = validateLine(line);
        if (message) throw new Error(message);
        const path = join(await workFolder(workItem), 'ledger.md');
        const existing = await readFile(path, 'utf8').catch(() => '');
        await appendFile(path, `${existing === '' || existing.endsWith('\n') ? '' : '\n'}${line}\n`);
        return { appended: line };
      },
    },
    step_check: {
      description: 'Run the exit check of a step for a work item (lock violations are read through git show).',
      inputSchema: object({ workItem: str, step: { type: 'string', enum: STEPS } }, ['workItem', 'step']),
      handler: async ({ workItem, step }) => {
        const input = await loadStepInput({ workFolder: await workFolder(workItem), home });
        return { ...checkStep({ step, ...input }), lockViolations: input.lockViolations };
      },
    },
    profile_check: {
      description: 'List the paths and globs of a repo profile that match no file in the repo.',
      inputSchema: object({ repoPath: str }, ['repoPath']),
      handler: async ({ repoPath }) => ({
        stale: await staleEntries(parseProfile(await readFile(await activeRepoProfile(repoPath), 'utf8')), {
          repoRoot: repoPath,
          exists: (path) => access(path).then(() => true, () => false),
          glob: findFiles,
        }),
      }),
    },
    run_repo_command: {
      description: 'Run a command that the repo profile names (install, build, lint, test-unit, ...) in the repo; returns the exit code and the last 200 lines.',
      inputSchema: object({ repoPath: str, name: str }, ['repoPath', 'name']),
      handler: async ({ repoPath, name }) => {
        const command = await profileCommand({ profilePath: await activeRepoProfile(repoPath), name });
        const { code, stdout, stderr } = await runCommand({ command, cwd: repoPath });
        return { name, command, code, output: lastLines(`${stdout}${stderr ? `\n${stderr}` : ''}`) };
      },
    },
    row_check: {
      description: 'Check the requirement rows of one file with the prefixes and row length of the repo profile.',
      inputSchema: object({ repoPath: str, file: str }, ['repoPath', 'file']),
      handler: async ({ repoPath, file }) => {
        const profilePath = await activeRepoProfile(repoPath);
        const inside = relative(resolve(repoPath), resolve(repoPath, file));
        if (inside === '..' || inside.startsWith(`..${sep}`) || isAbsolute(inside)) throw new Error(`file ${file} resolves outside repoPath`);
        return { findings: await checkRowFile({ repoPath, profilePath, file }) };
      },
    },
    plugins_list: {
      description: 'List the folders under ~/.copilot/installed-plugins/.',
      inputSchema: object({}),
      handler: async () => {
        const entries = await readdir(join(home, '.copilot', 'installed-plugins'), { withFileTypes: true }).catch(() => []);
        return { plugins: entries.filter((entry) => entry.isDirectory()).map((entry) => entry.name).sort() };
      },
    },
  };
}

async function serve() {
  const pluginRoot = join(dirname(fileURLToPath(import.meta.url)), '..');
  const tools = createTools({ home: homedir(), pluginRoot });
  const send = (message) => process.stdout.write(`${JSON.stringify(message)}\n`);
  let queue = Promise.resolve();
  const lines = createInterface({ input: process.stdin, crlfDelay: Infinity });
  lines.on('line', (line) => {
    if (line.trim() === '') return;
    queue = queue.then(async () => {
      let message;
      try {
        message = JSON.parse(line);
      } catch {
        send({ jsonrpc: '2.0', id: null, error: { code: -32700, message: 'parse error' } });
        return;
      }
      const response = await handle(message, tools);
      if (response) send(response);
    });
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await serve();
