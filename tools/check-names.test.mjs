import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { mkdtemp, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { findBanned } from './check-names.mjs';

// Input shape assumed (see the report): files is a list of { file, text }; words is a list of strings;
// a finding is { file, line, word } with a 1-based line and the word as it appears in the list.
const file = (name, ...lines) => ({ file: name, text: lines.join('\n') });

test('[SW-FR-NAMES-1] findBanned reports each line that holds a banned single word, without case', () => {
  const found = findBanned([file('a.md', 'clean line', 'Uses Acme here', 'also ACME again')], ['acme']);
  assert.deepEqual(found, [
    { file: 'a.md', line: 2, word: 'acme' },
    { file: 'a.md', line: 3, word: 'acme' },
  ]);
});

test('[SW-FR-NAMES-1] findBanned matches a single word only as a whole word', () => {
  const found = findBanned([file('a.md', 'acmeist and macmes and acme-less', 'plain acme.')], ['acme']);
  assert.deepEqual(found, [
    { file: 'a.md', line: 1, word: 'acme' },
    { file: 'a.md', line: 2, word: 'acme' },
  ]);
});

test('[SW-FR-NAMES-1] findBanned does not report a single word that only occurs inside another word', () => {
  assert.deepEqual(findBanned([file('a.md', 'acmeist', 'unacmed', 'macme')], ['acme']), []);
});

test('[SW-FR-NAMES-1] findBanned matches a phrase anywhere in a line, without case', () => {
  const found = findBanned([file('a.md', 'by Blue Sky Inc today', 'blue skyline')], ['blue sky']);
  assert.deepEqual(found, [
    { file: 'a.md', line: 1, word: 'blue sky' },
    { file: 'a.md', line: 2, word: 'blue sky' },
  ]);
});

test('[SW-FR-NAMES-1] findBanned treats characters of a phrase literally', () => {
  const found = findBanned([file('a.md', 'about node.js here', 'about nodexjs here')], ['node.js']);
  assert.deepEqual(found, [{ file: 'a.md', line: 1, word: 'node.js' }]);
});

test('[SW-FR-NAMES-1] findBanned reports each file and each banned word on one line separately', () => {
  const found = findBanned([file('a.md', 'alpha and beta'), file('b.md', 'nothing', 'beta')], ['alpha', 'beta']);
  assert.deepEqual(
    found.map((f) => [f.file, f.line, f.word]).sort(),
    [['a.md', 1, 'alpha'], ['a.md', 1, 'beta'], ['b.md', 2, 'beta']],
  );
});

test('[SW-FR-NAMES-1] findBanned reports nothing for clean text, no words or no files', () => {
  assert.deepEqual(findBanned([file('a.md', 'all clean')], ['acme']), []);
  assert.deepEqual(findBanned([file('a.md', 'acme')], []), []);
  assert.deepEqual(findBanned([], ['acme']), []);
});

test('[SW-FR-NAMES-1] findBanned counts lines in a file with CRLF line ends', () => {
  const found = findBanned([{ file: 'a.md', text: 'one\r\ntwo acme\r\nthree' }], ['acme']);
  assert.deepEqual(found, [{ file: 'a.md', line: 2, word: 'acme' }]);
});

test('[SW-FR-NAMES-2] check-names exits with code 2 and says where the list goes when no list file and no BANNED_WORDS exist', async () => {
  const home = await mkdtemp(join(tmpdir(), 'sw-names-home-'));
  const cwd = await mkdtemp(join(tmpdir(), 'sw-names-cwd-'));
  try {
    await writeFile(join(cwd, 'a.md'), 'some text\n');
    const script = fileURLToPath(new URL('./check-names.mjs', import.meta.url));
    const env = { ...process.env, HOME: home, USERPROFILE: home };
    delete env.BANNED_WORDS;
    const result = spawnSync(process.execPath, [script], { cwd, env, encoding: 'utf8', timeout: 10000 });
    assert.equal(result.status, 2);
    const said = `${result.stdout}\n${result.stderr}`;
    assert.match(said, /banned-words\.txt/);
    assert.match(said, /\.story-workflow/);
    assert.match(said, /BANNED_WORDS/);
  } finally {
    await rm(home, { recursive: true, force: true });
    await rm(cwd, { recursive: true, force: true });
  }
});
