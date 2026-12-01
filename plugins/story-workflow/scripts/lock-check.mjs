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

const safeCommit = (commit) => /^[0-9a-f]{4,64}$/i.test(commit);
const safeFile = (file) => file !== '' && !file.startsWith('-') && !file.includes('..');

function groupReds(reds) {
  const groups = new Map();
  for (const red of reds) {
    const key = `${red.repo}\0${red.file}`;
    groups.set(key, [...(groups.get(key) ?? []), red]);
  }
  return [...groups.values()].map((group) => [...group].sort((a, b) => String(a.date).localeCompare(String(b.date))));
}

export async function lockViolations({ ledger, readAtCommit, readNow } = {}) {
  const unlocked = new Set(ledger.unlocks.map((u) => `${u.repo}\0${u.file}`));
  const violations = [];
  for (const group of groupReds(ledger.red)) {
    const { repo, file } = group[0];
    if (unlocked.has(`${repo}\0${file}`)) continue;
    const earliest = group[0];
    const latest = group[group.length - 1];
    if (!safeFile(file) || !group.every((red) => safeCommit(red.commit))) {
      violations.push({ testFile: file, repo, removed: [], added: [], reason: `unreadable red entry: the commit must be 4 to 64 hex characters and the file a plain repo path` });
      continue;
    }
    const before = await readOrNull(() => readAtCommit({ repo, commit: earliest.commit, file }));
    const latestText = latest === earliest ? before : await readOrNull(() => readAtCommit({ repo, commit: latest.commit, file }));
    const failed = before.error ? { error: before.error, commit: earliest.commit } : latestText.error ? { error: latestText.error, commit: latest.commit } : null;
    if (failed) {
      violations.push({ testFile: file, repo, removed: [], added: [], reason: `cannot read the file at commit ${failed.commit}: ${failed.error.message}` });
      continue;
    }
    const now = await readOrNull(() => readNow({ repo, file }));
    const newLines = now.error ? [] : assertionLines(now.text);
    const removed = without(assertionLines(before.text), newLines);
    const added = without(newLines, assertionLines(latestText.text));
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
  if (!safeCommit(commit) || !safeFile(file)) throw new Error('unreadable red entry: not a plain commit hash and repo path');
  const { stdout } = await execFileAsync('git', ['show', '--end-of-options', `${commit}:${file}`], { cwd: repoPath, maxBuffer: 32 * 1024 * 1024 });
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
