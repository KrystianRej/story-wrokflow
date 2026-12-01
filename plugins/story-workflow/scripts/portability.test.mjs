import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdir, readFile, access } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';

// SW-NFR-PORT-1 is a static rule: it holds from the first line, so this file has no red run by nature.
const pluginRoot = fileURLToPath(new URL('..', import.meta.url));
const repoRoot = join(pluginRoot, '..', '..');

async function mjsFiles(dir) {
  const out = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) out.push(...(await mjsFiles(path)));
    else if (entry.name.endsWith('.mjs')) out.push(path);
  }
  return out;
}

test('[SW-NFR-PORT-1] every script, server and tool imports only node: modules or relative files', async () => {
  const files = [...(await mjsFiles(join(pluginRoot, 'scripts'))), ...(await mjsFiles(join(pluginRoot, 'mcp'))), ...(await mjsFiles(join(repoRoot, 'tools')))];
  assert.ok(files.length >= 10, `found ${files.length} files`);
  const offenders = [];
  for (const path of files) {
    const text = await readFile(path, 'utf8');
    for (const match of text.matchAll(/(?:from\s+|import\s*\(\s*|import\s+)['"]([^'"]+)['"]/g)) {
      const spec = match[1];
      if (!spec.startsWith('node:') && !spec.startsWith('.')) offenders.push(`${path}: ${spec}`);
    }
  }
  assert.deepEqual(offenders, []);
});

test('[SW-NFR-PORT-1] the repo has no package.json that declares dependencies', async () => {
  for (const dir of [repoRoot, pluginRoot]) {
    const text = await readFile(join(dir, 'package.json'), 'utf8').catch(() => null);
    if (text === null) continue;
    const json = JSON.parse(text);
    assert.deepEqual(Object.keys({ ...json.dependencies, ...json.devDependencies, ...json.optionalDependencies }), []);
  }
  await access(repoRoot);
});
