import { readdir } from 'node:fs/promises';

const escapeChar = (ch) => ch.replace(/[.+^${}()|[\]\\]/g, '\\$&');

export function globToRegExp(pattern) {
  let source = '';
  const p = String(pattern).replace(/\\/g, '/').replace(/^\.\//, '');
  for (let i = 0; i < p.length; i++) {
    const ch = p[i];
    if (ch === '*' && p[i + 1] === '*') {
      if (p[i + 2] === '/') {
        source += '(?:.*/)?';
        i += 2;
      } else {
        source += '.*';
        i += 1;
      }
    } else if (ch === '*') source += '[^/]*';
    else if (ch === '?') source += '[^/]';
    else source += escapeChar(ch);
  }
  return new RegExp(`^${source}$`, 'i');
}

export function matchesGlob(pattern, relativePath) {
  return globToRegExp(pattern).test(String(relativePath).replace(/\\/g, '/'));
}

const SKIPPED_DIRS = new Set(['node_modules', '.git']);

export async function findFiles({ pattern, cwd }) {
  const regex = globToRegExp(pattern);
  const matches = [];
  async function walk(relative) {
    let entries;
    try {
      entries = await readdir(relative ? `${cwd}/${relative}` : cwd, { withFileTypes: true });
    } catch {
      return;
    }
    for (const entry of entries) {
      const path = relative ? `${relative}/${entry.name}` : entry.name;
      if (entry.isDirectory()) {
        if (!SKIPPED_DIRS.has(entry.name)) await walk(path);
      } else if (regex.test(path)) matches.push(path);
    }
  }
  await walk('');
  return matches;
}
