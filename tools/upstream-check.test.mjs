import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseSources, changedSince } from './upstream-check.mjs';

// compare({ repo, sha }) is assumed to return the list of paths that changed between sha and the upstream default
// branch of repo (see the report). A result entry is { path, sha, changed }.
const skill = [
  '---',
  'name: designing-things',
  "description: 'Designs things.'",
  '---',
  'source: acme-org/skill-pack@d1478fcb140db0b93c0c8df17bcfd311844749d0 skills/design/SKILL.md',
  'source: acme-org/skill-pack@d1478fcb140db0b93c0c8df17bcfd311844749d0 skills/design/deepening.md',
  'source: other-org/other-repo@0123abc skills/x/SKILL.md',
  "Adapted from the pack's skills, MIT licence (see THIRD-PARTY-NOTICES.md).",
  '',
  '# Body',
  'The word source: appears in prose but not as a line start.',
].join('\n');

test('[SW-FR-UP-1] parseSources reads every source line with its repo, sha and path, in order', () => {
  assert.deepEqual(parseSources(skill), [
    { repo: 'acme-org/skill-pack', sha: 'd1478fcb140db0b93c0c8df17bcfd311844749d0', path: 'skills/design/SKILL.md' },
    { repo: 'acme-org/skill-pack', sha: 'd1478fcb140db0b93c0c8df17bcfd311844749d0', path: 'skills/design/deepening.md' },
    { repo: 'other-org/other-repo', sha: '0123abc', path: 'skills/x/SKILL.md' },
  ]);
});

test('[SW-FR-UP-1] parseSources of a skill with no source line is an empty list', () => {
  assert.deepEqual(parseSources('---\nname: x\n---\n# Body\n'), []);
  assert.deepEqual(parseSources(''), []);
});

test('[SW-FR-UP-1] parseSources reads source lines with CRLF line ends', () => {
  assert.deepEqual(parseSources('source: a/b@abc123 p/q.md\r\nnext'), [{ repo: 'a/b', sha: 'abc123', path: 'p/q.md' }]);
});

test('[SW-FR-UP-2] changedSince marks a path changed only when the comparison lists it', async () => {
  const sources = [
    { repo: 'acme-org/skill-pack', sha: 'aaa111', path: 'skills/design/SKILL.md' },
    { repo: 'acme-org/skill-pack', sha: 'aaa111', path: 'skills/design/deepening.md' },
  ];
  const compare = ({ repo, sha }) => {
    assert.equal(repo, 'acme-org/skill-pack');
    assert.equal(sha, 'aaa111');
    return ['README.md', 'skills/design/SKILL.md'];
  };
  assert.deepEqual(await changedSince({ sources, compare }), [
    { path: 'skills/design/SKILL.md', sha: 'aaa111', changed: true },
    { path: 'skills/design/deepening.md', sha: 'aaa111', changed: false },
  ]);
});

test('[SW-FR-UP-2] changedSince compares each source against its own repo and recorded commit', async () => {
  const sources = [
    { repo: 'one/a', sha: '111', path: 'x.md' },
    { repo: 'two/b', sha: '222', path: 'x.md' },
  ];
  const compare = ({ repo, sha }) => (repo === 'one/a' && sha === '111' ? ['x.md'] : []);
  assert.deepEqual(await changedSince({ sources, compare }), [
    { path: 'x.md', sha: '111', changed: true },
    { path: 'x.md', sha: '222', changed: false },
  ]);
});

test('[SW-FR-UP-2] changedSince of no sources is an empty list and does not call compare', async () => {
  let called = 0;
  const result = await changedSince({ sources: [], compare: () => { called += 1; return []; } });
  assert.deepEqual(result, []);
  assert.equal(called, 0);
});
