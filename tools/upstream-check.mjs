import { execFile } from 'node:child_process';
import { readdir, readFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);
const SOURCE_LINE = /^source:\s*([^\s@]+)@(\S+)\s+(.+?)\s*$/;

export function parseSources(skillText) {
  const sources = [];
  for (const line of String(skillText).split(/\r?\n/)) {
    const match = SOURCE_LINE.exec(line);
    if (match) sources.push({ repo: match[1], sha: match[2], path: match[3] });
  }
  return sources;
}

export async function changedSince({ sources, compare } = {}) {
  const changedFiles = new Map();
  const result = [];
  for (const { repo, sha, path } of sources) {
    const key = `${repo}@${sha}`;
    if (!changedFiles.has(key)) changedFiles.set(key, new Set(await compare({ repo, sha })));
    result.push({ path, sha, changed: changedFiles.get(key).has(path) });
  }
  return result;
}

async function markdownFiles(dir) {
  const files = [];
  let entries;
  try {
    entries = await readdir(dir, { withFileTypes: true });
  } catch {
    return files;
  }
  for (const entry of entries) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) files.push(...(await markdownFiles(path)));
    else if (entry.name.endsWith('.md')) files.push(path);
  }
  return files;
}

async function compareWithGitHub({ repo, sha }) {
  const { stdout } = await execFileAsync('gh', ['api', `repos/${repo}/compare/${sha}...main`, '--jq', '.files[].filename'], { maxBuffer: 16 * 1024 * 1024 });
  return stdout.split(/\r?\n/).filter(Boolean);
}

async function main() {
  const repoRoot = join(dirname(fileURLToPath(import.meta.url)), '..');
  const plugin = join(repoRoot, 'plugins', 'story-workflow');
  const files = [...(await markdownFiles(join(plugin, 'skills'))), ...(await markdownFiles(join(plugin, 'com.github.copilot', 'agents')))];
  const owners = [];
  for (const file of files) {
    for (const source of parseSources(await readFile(file, 'utf8'))) owners.push({ file, source });
  }
  const results = await changedSince({ sources: owners.map((o) => o.source), compare: compareWithGitHub });
  let changed = 0;
  results.forEach((result, i) => {
    if (!result.changed) return;
    changed += 1;
    const { file, source } = owners[i];
    console.log(`changed upstream: ${source.repo} ${result.path} since ${result.sha} (used by ${file.slice(repoRoot.length + 1)})`);
  });
  console.log(`${results.length} sources checked, ${changed} changed`);
  return changed ? 1 : 0;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  process.exitCode = await main().catch((error) => {
    console.error(error.message);
    return 2;
  });
}
