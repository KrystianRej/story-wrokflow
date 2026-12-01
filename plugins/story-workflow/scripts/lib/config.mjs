import { join } from 'node:path';

async function readJson(readFile, path) {
  try {
    return JSON.parse(await readFile(path));
  } catch {
    return null;
  }
}

export async function readConfig({ home, readFile } = {}) {
  const parsed = (await readJson(readFile, join(home, '.story-workflow', 'config.json'))) ?? {};
  return {
    docsRepoPath: parsed.docsRepoPath ?? null,
    workRoot: parsed.workRoot ?? join(home, '.story-workflow', 'work'),
  };
}

export function readActive({ home, readFile } = {}) {
  return readJson(readFile, join(home, '.story-workflow', 'active.json'));
}

function normalize(path) {
  return String(path).replace(/\\/g, '/').replace(/\/+$/, '').toLowerCase();
}

export const samePath = (a, b) => normalize(a) === normalize(b);

export function isInsideActiveRepo(active, cwd) {
  if (!active || !Array.isArray(active.repos) || typeof cwd !== 'string') return false;
  const here = normalize(cwd);
  return active.repos.some((repo) => {
    const root = normalize(repo);
    return here === root || here.startsWith(`${root}/`);
  });
}
