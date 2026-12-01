import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseProfile, staleEntries } from './profile.mjs';

// Shape assumed (CONTRACTS section 6 does not fix it, see the report):
// commands {Name: Command}, requirements {Key: Value}, prs {Key: Value};
// flaggedPaths, repoSkills, lessons are arrays of rows keyed by the column headers; a missing section is {} or [].
const profileText = [
  '# Profile: widgets',
  '',
  '## Commands',
  '',
  '| Name | Command |',
  '| --- | --- |',
  '| install | npm ci |',
  '| test-unit | npm run test:unit |',
  '| trace-required | npm run trace:required |',
  '',
  '## Requirements',
  '',
  '| Key | Value |',
  '| --- | --- |',
  '| index | `docs/INDEX.md` |',
  '| row-files | `docs/rows/**/*.md` |',
  '| prefixes | LOGIN, FORM |',
  '| test-globs | `**/*.spec.ts`, `src/**/*.test.ts` |',
  '',
  '## Flagged paths',
  '',
  '| Paths | Flag |',
  '| --- | --- |',
  '| `src/contract/**` | contract |',
  '| `db/migrations/**`, `db/seeds/**` | migration |',
  '',
  '## Repo skills by step',
  '',
  '| Skill or agent | Step | Paths | When |',
  '| --- | --- | --- | --- |',
  '| layout-rules | build | `src/ui/**` | a layout changes |',
  '',
  '## PRs and commits',
  '',
  '| Key | Value |',
  '| --- | --- |',
  '| pr-template | `.github/PULL_REQUEST_TEMPLATE.md` |',
  '| commit-hook-writes-ab | yes |',
  '',
  '## Lessons for this repo',
  '',
  '| Lesson | Rule |',
  '| --- | --- |',
  '| a snapshot hid a bug | read every snapshot diff |',
  '',
].join('\n');

test('[SW-FR-PROF-1] parseProfile reads the Commands section by its Name and Command columns', () => {
  assert.deepEqual(parseProfile(profileText).commands, {
    install: 'npm ci',
    'test-unit': 'npm run test:unit',
    'trace-required': 'npm run trace:required',
  });
});

test('[SW-FR-PROF-1] parseProfile reads the Flagged paths, Repo skills, PRs and Lessons sections by their columns', () => {
  const profile = parseProfile(profileText);
  assert.equal(profile.flaggedPaths.length, 2);
  assert.equal(profile.flaggedPaths[0].Flag, 'contract');
  assert.equal(profile.flaggedPaths[1].Flag, 'migration');
  assert.deepEqual(profile.repoSkills.map((row) => [row['Skill or agent'], row.Step, row.When]), [['layout-rules', 'build', 'a layout changes']]);
  assert.equal(profile.prs['commit-hook-writes-ab'], 'yes');
  assert.deepEqual(profile.lessons, [{ Lesson: 'a snapshot hid a bug', Rule: 'read every snapshot diff' }]);
});

test('[SW-FR-PROF-1] parseProfile reads the Requirements section by its Key and Value columns', () => {
  const requirements = parseProfile(profileText).requirements;
  assert.equal(requirements.prefixes, 'LOGIN, FORM');
  assert.deepEqual(Object.keys(requirements), ['index', 'row-files', 'prefixes', 'test-globs']);
});

test('[SW-FR-PROF-1] parseProfile returns an empty value for each section the file does not have', () => {
  const profile = parseProfile('# Profile\n\n## Commands\n\n| Name | Command |\n| --- | --- |\n| install | npm ci |\n');
  assert.deepEqual(profile, {
    commands: { install: 'npm ci' },
    requirements: {},
    flaggedPaths: [],
    repoSkills: [],
    prs: {},
    lessons: [],
  });
});

test('[SW-FR-PROF-1] parseProfile of an empty file has every section empty', () => {
  assert.deepEqual(parseProfile(''), { commands: {}, requirements: {}, flaggedPaths: [], repoSkills: [], prs: {}, lessons: [] });
});

// Fake file system: the repo holds these files (relative to repoRoot). exists and glob may be called with a
// relative or an absolute path, a string or a { pattern } object.
function fakeRepo(repoRoot, files, globMatches) {
  const root = repoRoot.replace(/\\/g, '/').toLowerCase();
  const rel = (p) => {
    const s = String(p).replace(/\\/g, '/').toLowerCase();
    return s.startsWith(root + '/') ? s.slice(root.length + 1) : s;
  };
  const set = new Set(files.map((f) => f.toLowerCase()));
  const exists = (p) => set.has(rel(p));
  const glob = (...args) => {
    const pattern = typeof args[0] === 'string' ? args[0] : args[0].pattern;
    if (set.has(rel(pattern))) return [pattern];
    return globMatches[pattern] ?? [];
  };
  return { exists, glob };
}

test('[SW-FR-PROF-2] staleEntries lists each path or glob in the six named keys and sections that matches no file', async () => {
  const repoRoot = 'C:\\work\\widgets';
  const { exists, glob } = fakeRepo(repoRoot, ['docs/INDEX.md', 'a/x.spec.ts'], { '**/*.spec.ts': ['a/x.spec.ts'] });
  const stale = await staleEntries(parseProfile(profileText), { repoRoot, exists, glob });
  assert.deepEqual(stale.map((entry) => entry.value).sort(), [
    '.github/PULL_REQUEST_TEMPLATE.md',
    'db/migrations/**',
    'db/seeds/**',
    'docs/rows/**/*.md',
    'src/contract/**',
    'src/ui/**',
    'src/**/*.test.ts',
  ].sort());
  for (const entry of stale) {
    assert.equal(typeof entry.section, 'string');
    assert.notEqual(entry.section, '');
    assert.equal(typeof entry.why, 'string');
    assert.notEqual(entry.why, '');
  }
});

test('[SW-FR-PROF-2] staleEntries lists nothing when every path and glob matches a file', async () => {
  const repoRoot = '/work/widgets';
  const files = ['docs/INDEX.md', '.github/PULL_REQUEST_TEMPLATE.md'];
  const globMatches = {
    'docs/rows/**/*.md': ['docs/rows/a.md'],
    '**/*.spec.ts': ['x.spec.ts'],
    'src/**/*.test.ts': ['src/a.test.ts'],
    'src/contract/**': ['src/contract/c.ts'],
    'db/migrations/**': ['db/migrations/1.sql'],
    'db/seeds/**': ['db/seeds/1.sql'],
    'src/ui/**': ['src/ui/a.ts'],
  };
  const { exists, glob } = fakeRepo(repoRoot, files, globMatches);
  assert.deepEqual(await staleEntries(parseProfile(profileText), { repoRoot, exists, glob }), []);
});

test('[SW-FR-PROF-2] staleEntries does not check values of keys the row does not name', async () => {
  const text = [
    '## Requirements', '', '| Key | Value |', '| --- | --- |',
    '| prefixes | NOPE/NOWHERE |', '| bug-ticket-format | missing/**/path.md |', '| index | `docs/INDEX.md` |', '',
  ].join('\n');
  const repoRoot = '/work/widgets';
  const { exists, glob } = fakeRepo(repoRoot, ['docs/INDEX.md'], {});
  assert.deepEqual(await staleEntries(parseProfile(text), { repoRoot, exists, glob }), []);
});
