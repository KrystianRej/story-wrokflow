import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isInsideActiveRepo, samePath } from './config.mjs';
import { matchesGlob } from './glob.mjs';

const cases = [
  ['the same path', 'C:\\work\\widgets', 'C:\\work\\widgets', true],
  ['forward slashes against backslashes', 'C:\\work\\widgets', 'C:/work/widgets', true],
  ['a different drive letter case', 'c:\\work\\widgets', 'C:\\work\\widgets', true],
  ['a different folder case', 'C:\\Work\\Widgets', 'c:/work/widgets', true],
  ['a trailing separator on one side', 'C:\\work\\widgets\\', 'C:/work/widgets', true],
  ['a POSIX path with a trailing slash', '/home/dev/widgets/', '/home/dev/widgets', true],
  ['a sibling folder with the same prefix', 'C:\\work\\widgets', 'C:\\work\\widgets-old', false],
  ['a parent folder', 'C:\\work\\widgets', 'C:\\work', false],
  ['another drive', 'C:\\work\\widgets', 'D:\\work\\widgets', false],
];

for (const [title, a, b, expected] of cases) {
  test(`[SW-NFR-PORT-2] samePath treats ${title} as ${expected ? 'one path' : 'two paths'}`, () => {
    assert.equal(samePath(a, b), expected);
    assert.equal(samePath(b, a), expected);
  });
}

const inside = [
  ['a subfolder with forward slashes', 'C:\\work\\widgets', 'C:/work/widgets/src/app', true],
  ['a subfolder in another case', 'c:/WORK/Widgets', 'C:\\work\\widgets\\SRC', true],
  ['a POSIX subfolder', '/home/dev/widgets', '/home/dev/widgets/src', true],
  ['a sibling with the same prefix', 'C:\\work\\widgets', 'C:\\work\\widgets-old\\src', false],
  ['the parent folder', 'C:\\work\\widgets', 'C:\\work', false],
];

for (const [title, repo, cwd, expected] of inside) {
  test(`[SW-NFR-PORT-2] isInsideActiveRepo says ${expected} for ${title}`, () => {
    assert.equal(isInsideActiveRepo({ repos: [repo] }, cwd), expected);
  });
}

test('[SW-NFR-PORT-2] a profile glob matches a path with backslashes the same as one with forward slashes', () => {
  assert.equal(matchesGlob('**/*.test.ts', 'src/a/b.test.ts'), true);
  assert.equal(matchesGlob('**/*.test.ts', 'src\\a\\b.test.ts'), true);
  assert.equal(matchesGlob('src\\**\\*.test.ts', 'src/a/b.test.ts'), true);
  assert.equal(matchesGlob('**/*.test.ts', 'src/a/b.ts'), false);
});
