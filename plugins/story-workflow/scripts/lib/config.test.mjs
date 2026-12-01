import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readConfig, readActive, isInsideActiveRepo } from './config.mjs';

// Fakes: readFile(path) returns text or throws an ENOENT error. Paths are compared with / separators and lower case.
const norm = (p) => String(p).replace(/\\/g, '/').toLowerCase();
function fakeFs(files) {
  const map = new Map(Object.entries(files).map(([k, v]) => [norm(k), v]));
  return (path) => {
    const key = norm(path);
    if (!map.has(key)) throw Object.assign(new Error(`ENOENT ${path}`), { code: 'ENOENT' });
    return map.get(key);
  };
}
const home = '/home/dev';

test('[SW-FR-CFG-1] defaults workRoot to <home>/.story-workflow/work when config.json is missing', async () => {
  const config = await readConfig({ home, readFile: fakeFs({}) });
  assert.equal(norm(config.workRoot), '/home/dev/.story-workflow/work');
});

test('[SW-FR-CFG-1] defaults workRoot when config.json has no workRoot and keeps docsRepoPath', async () => {
  const readFile = fakeFs({ '/home/dev/.story-workflow/config.json': '{ "docsRepoPath": "D:\\\\docs" }' });
  const config = await readConfig({ home, readFile });
  assert.equal(norm(config.workRoot), '/home/dev/.story-workflow/work');
  assert.equal(config.docsRepoPath, 'D:\\docs');
});

test('[SW-FR-CFG-1] keeps the workRoot that config.json names, unchanged', async () => {
  const readFile = fakeFs({
    '/home/dev/.story-workflow/config.json': '{ "docsRepoPath": "D:\\\\docs", "workRoot": "E:\\\\stories" }',
  });
  const config = await readConfig({ home, readFile });
  assert.deepEqual(config, { docsRepoPath: 'D:\\docs', workRoot: 'E:\\stories' });
});

test('[SW-FR-CFG-2] readActive returns null when active.json is missing', async () => {
  assert.equal(await readActive({ home, readFile: fakeFs({}) }), null);
});

test('[SW-FR-CFG-2] readActive returns null when active.json is not valid JSON', async () => {
  const readFile = fakeFs({ '/home/dev/.story-workflow/active.json': '{ "workItem": "12' });
  assert.equal(await readActive({ home, readFile }), null);
});

test('[SW-FR-CFG-2] readActive returns the parsed active.json', async () => {
  const active = { workItem: '1234', repos: ['C:\\work\\widgets'], since: '2026-01-02T03:04:05.000Z' };
  const readFile = fakeFs({ '/home/dev/.story-workflow/active.json': JSON.stringify(active) });
  assert.deepEqual(await readActive({ home, readFile }), active);
});

const active = { workItem: '1234', repos: ['C:\\work\\widgets', '/srv/bff'], since: '2026-01-02T03:04:05.000Z' };

for (const [title, cwd, expected] of [
  ['equals the repo root', 'C:\\work\\widgets', true],
  ['is below the repo root with backslashes', 'C:\\work\\widgets\\src\\app', true],
  ['is below the repo root with forward slashes', 'C:/work/widgets/src/app', true],
  ['differs only in case', 'c:\\WORK\\Widgets\\src', true],
  ['is below a POSIX repo root', '/srv/bff/src', true],
  ['has a trailing separator', 'C:\\work\\widgets\\', true],
  ['is a sibling that shares the name prefix', 'C:\\work\\widgets-extra\\src', false],
  ['is the parent of the repo root', 'C:\\work', false],
  ['is in another drive', 'D:\\work\\widgets', false],
]) {
  test(`[SW-FR-CFG-3] isInsideActiveRepo is ${expected} when cwd ${title}`, () => {
    assert.equal(isInsideActiveRepo(active, cwd), expected);
  });
}

test('[SW-FR-CFG-3] isInsideActiveRepo is false when there is no active work item', () => {
  assert.equal(isInsideActiveRepo(null, 'C:\\work\\widgets'), false);
});
