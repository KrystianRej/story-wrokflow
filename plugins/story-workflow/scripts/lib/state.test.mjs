import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseState, formatState } from './state.mjs';

const sample = [
  'work-item: 1234 · parent: 1200 · type: User Story',
  'step: understand',
  'hotfix: no',
  'repos: widgets=C:\\work\\widgets, bff=D:\\code\\bff',
  'branches: widgets=story/1234, bff=story/1234',
  'parts: acceptance-criteria, design-doc, rows',
  'skipped: adr=no new decision',
  'approved-ac: approved-ac.md',
  'docs-pr: https://dev.example/org/docs/pr/5',
  '',
].join('\n');

const expected = {
  'work-item': '1234',
  parent: '1200',
  type: 'User Story',
  step: 'understand',
  hotfix: 'no',
  repos: 'widgets=C:\\work\\widgets, bff=D:\\code\\bff',
  branches: 'widgets=story/1234, bff=story/1234',
  parts: 'acceptance-criteria, design-doc, rows',
  skipped: 'adr=no new decision',
  'approved-ac': 'approved-ac.md',
  'docs-pr': 'https://dev.example/org/docs/pr/5',
};

test('[SW-FR-STATE-1] parseState reads every pair, including three on one line and values with colons', () => {
  assert.deepEqual(parseState(sample), expected);
});

test('[SW-FR-STATE-1] parseState reads an empty value and tolerates CRLF line ends', () => {
  const text = 'step: build\r\nrepos:\r\nparts: rows\r\n';
  assert.deepEqual(parseState(text), { step: 'build', repos: '', parts: 'rows' });
});

test('[SW-FR-STATE-1] parseState of an empty text is an empty object', () => {
  assert.deepEqual(parseState(''), {});
});

test('[SW-FR-STATE-1] formatState of a parsed state parses back to the same pairs', () => {
  assert.deepEqual(parseState(formatState(expected)), expected);
});

test('[SW-FR-STATE-1] formatState writes the keys in the order of CONTRACTS section 5, whatever the object order', () => {
  const scrambled = {
    'docs-pr': 'none',
    parts: 'rows',
    step: 'build',
    'work-item': '9',
    hotfix: 'no',
    repos: 'widgets=C:\\w',
    branches: 'widgets=b',
    skipped: 'adr=x',
    'approved-ac': 'approved-ac.md',
    type: 'Bug',
    parent: '8',
  };
  const text = formatState(scrambled);
  const order = ['work-item:', 'parent:', 'type:', 'step:', 'hotfix:', 'repos:', 'branches:', 'parts:', 'skipped:', 'approved-ac:', 'docs-pr:'];
  const positions = order.map((key) => text.indexOf(key));
  assert.ok(positions.every((p) => p >= 0), `every key is written, positions ${positions}`);
  assert.deepEqual(positions, [...positions].sort((a, b) => a - b), 'keys follow the contract order');
});
