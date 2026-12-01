import { execFile } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { promisify } from 'node:util';
import { assertionLines } from './lib/assertions.mjs';
import { parseLedger } from './lib/ledger.mjs';
import { parseState } from './lib/state.mjs';

const execFileAsync = promisify(execFile);

function without(lines, others) {
  const remaining = new Map();
  for (const line of others) remaining.set(line, (remaining.get(line) ?? 0) + 1);
  return lines.filter((line) => {
    const count = remaining.get(line) ?? 0;
    if (count > 0) remaining.set(line, count - 1);
    return count === 0;
  });
}

async function readOrNull(read) {
  try {
    return { text: await read() };
  } catch (error) {
    return { error };
  }
}

export async function lockViolations({ ledger, readAtCommit, readNow } = {}) {
  const unlocked = new Set(ledger.unlocks.map((u) => `${u.repo}\0${u.file}`));
  const done = new Set();
  const violations = [];
  for (const { repo, file, commit } of ledger.red) {
    const key = `${repo}\0${file}`;
    if (unlocked.has(key) || done.has(key)) continue;
    done.add(key);
    const before = await readOrNull(() => readAtCommit({ repo, commit, file }));
    if (before.error) {
      violations.push({ testFile: file, repo, removed: [], added: [], reason: `cannot read the file at commit ${commit}: ${before.error.message}` });
      continue;
    }
    const now = await readOrNull(() => readNow({ repo, file }));
    const oldLines = assertionLines(before.text);
    const newLines = now.error ? [] : assertionLines(now.text);
    const removed = without(oldLines, newLines);
    const added = without(newLines, oldLines);
    if (removed.length || added.length) {
      violations.push({ testFile: file, repo, removed, added, ...(now.error ? { reason: 'the file no longer exists' } : {}) });
    }
  }
  return violations;
}

export function repoPaths(state) {
  const paths = {};
  for (const entry of String(state.repos ?? '').split(',')) {
    const at = entry.indexOf('=');
    if (at > 0) paths[entry.slice(0, at).trim()] = entry.slice(at + 1).trim();
  }
  return paths;
}

function repoPathOf(paths, repo) {
  if (!paths[repo]) throw new Error(`state.md has no path for repo ${repo}`);
  return paths[repo];
}

export async function gitShow({ repoPath, commit, file }) {
  const { stdout } = await execFileAsync('git', ['show', `${commit}:${file}`], { cwd: repoPath, maxBuffer: 32 * 1024 * 1024 });
  return stdout;
}

export function lockViolationsFor({ ledger, paths }) {
  return lockViolations({
    ledger,
    readAtCommit: ({ repo, commit, file }) => gitShow({ repoPath: repoPathOf(paths, repo), commit, file }),
    readNow: ({ repo, file }) => readFile(join(repoPathOf(paths, repo), file), 'utf8'),
  });
}

async function main(args) {
  const at = args.indexOf('--work');
  const workFolder = at >= 0 ? args[at + 1] : undefined;
  if (!workFolder) {
    console.error('usage: lock-check.mjs --work <folder>');
    return 2;
  }
  const read = (name) => readFile(join(workFolder, name), 'utf8').catch(() => '');
  const ledger = parseLedger(await read('ledger.md'));
  const paths = repoPaths(parseState(await read('state.md')));
  const violations = await lockViolationsFor({ ledger, paths });
  for (const v of violations) {
    console.log(`${v.repo}: ${v.testFile}: ${v.reason ?? `${v.removed.length} assertion lines removed, ${v.added.length} added`}`);
  }
  return violations.length ? 1 : 0;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  process.exitCode = await main(process.argv.slice(2)).catch((error) => {
    console.error(error.message);
    return 2;
  });
}
