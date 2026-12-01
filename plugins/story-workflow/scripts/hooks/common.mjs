import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { homedir } from 'node:os';
import { pathToFileURL } from 'node:url';
import { isInsideActiveRepo, readActive, readConfig } from '../lib/config.mjs';
import { parseProfile } from '../lib/profile.mjs';
import { runCommand } from '../lib/run.mjs';

export const HOOK_TIMEOUT_MS = 4500;

const TIMED_OUT = Symbol('timed out');

function withTimeout(promise, ms) {
  let timer;
  const timeout = new Promise((resolve) => {
    timer = setTimeout(() => resolve(TIMED_OUT), ms);
  });
  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
}

export function toolArguments(input) {
  let args = input.toolArgs;
  if (typeof args === 'string') {
    try {
      args = JSON.parse(args);
    } catch {
      return {};
    }
  }
  return args && typeof args === 'object' ? args : {};
}

export function repoRootOf(active, cwd) {
  return active.repos.find((repo) => isInsideActiveRepo({ repos: [repo] }, cwd)) ?? null;
}

export async function readRepoProfile(ctx, repoRoot) {
  const { docsRepoPath } = await readConfig({ home: ctx.home, readFile: ctx.readFile });
  if (!docsRepoPath) return null;
  const name = repoRoot.replace(/[\\/]+$/, '').split(/[\\/]/).pop();
  try {
    return parseProfile(await ctx.readFile(`${docsRepoPath}/workflow/profiles/${name}.md`));
  } catch {
    return null;
  }
}

// Runs `body({ input, ctx, active, repoRoot })` only for an active work item and a working folder inside its repos.
// Any error or a stall past the time limit gives {} so a hook never blocks the developer.
export async function guarded(input, ctx, body) {
  const work = async () => {
    if (!input || typeof input !== 'object') return {};
    const active = await readActive({ home: ctx.home, readFile: ctx.readFile });
    const cwd = input.cwd ?? ctx.cwd;
    if (!active || !isInsideActiveRepo(active, cwd)) return {};
    return (await body({ input, ctx, active, repoRoot: repoRootOf(active, cwd) })) ?? {};
  };
  try {
    const result = await withTimeout(work(), HOOK_TIMEOUT_MS);
    return result === TIMED_OUT ? {} : result;
  } catch (error) {
    process.stderr.write(`hook error: ${error?.message ?? error}\n`);
    return {};
  }
}

export const deny = (reason) => ({ permissionDecision: 'deny', permissionDecisionReason: reason });

export function isMain(metaUrl) {
  return Boolean(process.argv[1]) && metaUrl === pathToFileURL(process.argv[1]).href;
}

async function readStdin() {
  const chunks = [];
  for await (const chunk of process.stdin) chunks.push(chunk);
  return Buffer.concat(chunks).toString('utf8');
}

export async function runHook(decide) {
  let output = {};
  try {
    const input = JSON.parse(await readStdin());
    const ctx = {
      home: homedir(),
      cwd: input?.cwd ?? process.cwd(),
      readFile: (path) => readFile(path, 'utf8'),
      exists: (path) => existsSync(path),
      run: (args) => runCommand({ ...args, timeoutMs: HOOK_TIMEOUT_MS - 500 }),
      now: () => new Date(),
    };
    output = await decide(input, ctx);
  } catch (error) {
    process.stderr.write(`hook error: ${error?.message ?? error}\n`);
  }
  process.stdout.write(`${JSON.stringify(output ?? {})}\n`, () => process.exit(0));
}
