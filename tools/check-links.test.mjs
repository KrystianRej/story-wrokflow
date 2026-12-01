import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { brokenLinks } from './check-links.mjs';

const script = fileURLToPath(new URL('./check-links.mjs', import.meta.url));

function withFolder(files, body) {
  const dir = mkdtempSync(join(tmpdir(), 'sw-links-'));
  try {
    for (const [name, text] of Object.entries(files)) {
      mkdirSync(dirname(join(dir, name)), { recursive: true });
      writeFileSync(join(dir, name), text);
    }
    return body(dir);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

const scan = (dir, name, text) => brokenLinks([{ file: join(dir, name), text }]);

test('[SW-FR-LINKS-1] brokenLinks reports a relative link whose target file does not exist, with the file and the link', () => {
  withFolder({ 'a.md': '# A\n' }, (dir) => {
    const file = join(dir, 'docs', 'b.md');
    assert.deepEqual(brokenLinks([{ file, text: 'See [the guide](guide.md) and [A](../a.md).\n' }]), [{ file, link: 'guide.md' }]);
  });
});

test('[SW-FR-LINKS-1] brokenLinks resolves a link from the folder of the file that holds it', () => {
  withFolder({ 'docs/guide.md': '#\n', 'guide.md': '#\n' }, (dir) => {
    assert.deepEqual(scan(dir, 'docs/b.md', '[x](guide.md) [y](../guide.md) [z](./guide.md)'), []);
    assert.deepEqual(scan(dir, 'b.md', '[x](docs/missing.md)').map((hit) => hit.link), ['docs/missing.md']);
  });
});

test('[SW-FR-LINKS-1] brokenLinks ignores a fragment, a query, an angle-bracket target and a title after the target', () => {
  withFolder({ 'a.md': '#\n', 'my file.md': '#\n' }, (dir) => {
    assert.deepEqual(scan(dir, 'b.md', '[a](a.md#top) [b](a.md?x=1) [c](<my file.md>) [d](a.md "A title") [e](my%20file.md)'), []);
  });
});

test('[SW-FR-LINKS-1] brokenLinks reports the link as written, without its fragment removed from a missing target', () => {
  withFolder({}, (dir) => {
    assert.deepEqual(scan(dir, 'b.md', '[a](gone.md#top)').map((hit) => hit.link), ['gone.md#top']);
  });
});

test('[SW-FR-LINKS-1] brokenLinks accepts a link to an existing folder', () => {
  withFolder({ 'docs/x.md': '#\n' }, (dir) => {
    assert.deepEqual(scan(dir, 'b.md', '[docs](docs/) [docs2](docs)'), []);
  });
});

test('[SW-FR-LINKS-1] brokenLinks skips web links, mail links and in-page anchors', () => {
  withFolder({}, (dir) => {
    assert.deepEqual(scan(dir, 'b.md', '[a](https://example.com/x.md) [b](http://example.com) [c](mailto:a@b.c) [d](#section) [e](//cdn.example.com/x)'), []);
  });
});

test('[SW-FR-LINKS-1] brokenLinks ignores links inside code fences and inline code', () => {
  withFolder({}, (dir) => {
    const text = ['Use `[x](missing.md)` like this:', '', '```md', '[y](also-missing.md)', '```', '', '~~~', '[z](third.md)', '~~~', ''].join('\n');
    assert.deepEqual(scan(dir, 'b.md', text), []);
  });
});

test('[SW-FR-LINKS-1] brokenLinks reports a reference-style definition and an image whose file is missing', () => {
  withFolder({}, (dir) => {
    const text = ['[ref]: missing-ref.md', '', '![shot](missing.png)'].join('\n');
    assert.deepEqual(scan(dir, 'b.md', text).map((hit) => hit.link), ['missing-ref.md', 'missing.png']);
  });
});

test('[SW-FR-LINKS-1] brokenLinks lists every broken link of every file in order', () => {
  withFolder({ 'ok.md': '#\n' }, (dir) => {
    const files = [
      { file: join(dir, 'one.md'), text: '[a](ok.md) [b](no1.md)\n[c](no2.md)' },
      { file: join(dir, 'two.md'), text: '[d](no3.md)' },
    ];
    assert.deepEqual(brokenLinks(files).map((hit) => [hit.file.slice(dir.length + 1), hit.link]), [['one.md', 'no1.md'], ['one.md', 'no2.md'], ['two.md', 'no3.md']]);
  });
});

test('[SW-FR-LINKS-1] brokenLinks of no files, or of files with no links, is empty', () => {
  assert.deepEqual(brokenLinks([]), []);
  assert.deepEqual(brokenLinks([{ file: 'a.md', text: 'Plain text, a [bracket] and (parens).' }]), []);
});

function gitRepo(files) {
  const dir = mkdtempSync(join(tmpdir(), 'sw-links-cli-'));
  for (const [name, text] of Object.entries(files)) {
    mkdirSync(dirname(join(dir, name)), { recursive: true });
    writeFileSync(join(dir, name), text);
  }
  execFileSync('git', ['init', '-q'], { cwd: dir });
  execFileSync('git', ['add', '.'], { cwd: dir });
  return dir;
}

test('[SW-FR-LINKS-1] check-links.mjs exits 1 and names the file and link when a tracked Markdown file has a broken link', () => {
  const dir = gitRepo({ 'README.md': '[docs](docs/guide.md)\n[gone](docs/gone.md)\n', 'docs/guide.md': '[back](../README.md)\n' });
  try {
    const result = spawnSync(process.execPath, [script], { cwd: dir, encoding: 'utf8' });
    assert.equal(result.status, 1);
    assert.match(result.stdout, /README\.md/);
    assert.match(result.stdout, /docs\/gone\.md/);
    assert.doesNotMatch(result.stdout, /guide\.md/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('[SW-FR-LINKS-1] check-links.mjs exits 0 when every tracked Markdown link resolves', () => {
  const dir = gitRepo({ 'README.md': '[docs](docs/guide.md)\n', 'docs/guide.md': '[back](../README.md)\n', 'notes.txt': '[x](missing.md)\n' });
  try {
    const result = spawnSync(process.execPath, [script], { cwd: dir, encoding: 'utf8' });
    assert.equal(result.status, 0, result.stdout);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
