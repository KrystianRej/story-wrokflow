import { test } from 'node:test';
import assert from 'node:assert/strict';
import { checkRows } from './row-check.mjs';

// Finding shape assumed (CONTRACTS gives { line, id, check, message } only, see the report):
// check is the number of the check in the requirements-agents brief, step 4; line is 1-based;
// severity is 'error' or 'warning' (checks 12 and 14 are warnings).
const header = ['# Rows', '', '| ID | Requirement | Source | Proof |', '| --- | --- | --- | --- |'];
const doc = (...rows) => [...header, ...rows].join('\n');
const options = { prefixes: ['LOGIN', 'FORM'], rowLength: 200, capability: false };
const only = (findings, check) => findings.filter((f) => f.check === check);

const goodRows = [
  '| FR-LOGIN-1 | When a visitor sends the form, the page shall show a thank-you message. | booking capability | e2e |',
  '| FM-LOGIN-2 | If the upstream service does not answer, then the page shall show a retry message. | booking capability | e2e |',
  '| C-FORM-1 | External. The upstream service answers within ten seconds, so the page shall wait that long. | booking capability | review |',
];

test('[SW-FR-ROW-1] checkRows reports nothing for well-formed rows of each kind', () => {
  const findings = checkRows(doc(...goodRows), { ...options, capability: true });
  assert.deepEqual(findings, []);
});

test('[SW-FR-ROW-1] checkRows reports a row with three cells at its line', () => {
  const findings = checkRows(doc(goodRows[0], '| FR-LOGIN-2 | The page shall load. | booking capability |'), options);
  const hits = only(findings, 1);
  assert.equal(hits.length, 1);
  assert.equal(hits[0].line, 6);
  assert.equal(hits[0].id, 'FR-LOGIN-2');
  assert.equal(typeof hits[0].message, 'string');
  assert.notEqual(hits[0].message, '');
});

test('[SW-FR-ROW-1] checkRows reports a row with five cells', () => {
  const findings = checkRows(doc('| FR-LOGIN-2 | The page shall load. | booking capability | unit | extra |'), options);
  assert.deepEqual(only(findings, 1).map((f) => f.line), [5]);
});

test('[SW-FR-ROW-1] checkRows does not check rows of a table with other headers', () => {
  const text = ['| Name | Value |', '| --- | --- |', '| a | b | c |'].join('\n');
  assert.deepEqual(checkRows(text, options), []);
});

test('[SW-FR-ROW-2] checkRows reports an ID that is not TYPE-PREFIX-n', () => {
  const findings = checkRows(doc('| LOGIN-1 | The page shall load. | booking capability | unit |'), options);
  assert.deepEqual(only(findings, 2).map((f) => [f.line, f.id]), [[5, 'LOGIN-1']]);
});

test('[SW-FR-ROW-2] checkRows reports a TYPE outside FR, FM, I, NFR and C', () => {
  const findings = checkRows(doc('| XX-LOGIN-1 | The page shall load. | booking capability | unit |'), options);
  assert.deepEqual(only(findings, 2).map((f) => f.id), ['XX-LOGIN-1']);
});

test('[SW-FR-ROW-2] checkRows reports a PREFIX that is not in the given prefixes', () => {
  const findings = checkRows(doc('| FR-OTHER-1 | The page shall load. | booking capability | unit |'), options);
  assert.deepEqual(only(findings, 2).map((f) => f.id), ['FR-OTHER-1']);
});

test('[SW-FR-ROW-2] checkRows accepts each TYPE and each given prefix', () => {
  const rows = ['FR', 'I', 'NFR'].flatMap((type) => ['LOGIN', 'FORM'].map((p) => `| ${type}-${p}-1 | The page shall load. | booking capability | unit |`));
  assert.deepEqual(checkRows(doc(...rows), options), []);
});

test('[SW-FR-ROW-2] checkRows reports an ID that appears twice', () => {
  const findings = checkRows(doc(goodRows[0], '| FR-LOGIN-1 | The page shall load. | booking capability | unit |'), options);
  const hits = only(findings, 2);
  assert.ok(hits.length >= 1, 'a duplicate ID is reported');
  assert.ok(hits.every((f) => f.id === 'FR-LOGIN-1'));
  assert.ok(hits.some((f) => f.line === 6), 'the second occurrence is reported');
});

test('[SW-FR-ROW-2] checkRows accepts C-n, NFR-FAMILY-n and NFR-FAMILY-PREFIX-n', () => {
  const rows = [
    '| C-1 | External. The upstream service answers within ten seconds, so the page shall wait. | booking capability | review |',
    '| NFR-PERF-1 | The page shall load within two seconds. | booking capability | e2e |',
    '| NFR-PERF-LOGIN-2 | The login page shall load within two seconds. | booking capability | e2e |',
  ];
  assert.deepEqual(checkRows(doc(...rows), options), []);
});

test('[SW-FR-ROW-2] checkRows reports an NFR-FAMILY-PREFIX-n ID whose PREFIX is not given, and a lower-case FAMILY', () => {
  const rows = [
    '| NFR-PERF-OTHER-1 | The page shall load. | booking capability | unit |',
    '| NFR-perf-1 | The page shall load. | booking capability | unit |',
  ];
  assert.deepEqual(only(checkRows(doc(...rows), options), 2).map((f) => f.id), ['NFR-PERF-OTHER-1', 'NFR-perf-1']);
});

test('[SW-FR-ROW-2] checkRows reports C-n without a number, FR-n and a duplicate C-n', () => {
  const rows = [
    '| C-x | External. The page shall wait. | booking capability | review |',
    '| FR-1 | The page shall load. | booking capability | unit |',
    '| C-1 | External. The page shall wait. | booking capability | review |',
    '| C-1 | External. The page shall wait again. | booking capability | review |',
  ];
  assert.deepEqual(only(checkRows(doc(...rows), options), 2).map((f) => [f.line, f.id]), [[5, 'C-x'], [6, 'FR-1'], [8, 'C-1']]);
});

test('[SW-FR-ROW-3] checkRows reports a requirement with no shall', () => {
  const findings = checkRows(doc('| FR-LOGIN-1 | The page must load. | booking capability | unit |'), options);
  assert.deepEqual(only(findings, 3).map((f) => f.id), ['FR-LOGIN-1']);
});

test('[SW-FR-ROW-3] checkRows reports a requirement with two shalls', () => {
  const findings = checkRows(doc('| FR-LOGIN-1 | The page shall load and the form shall open. | booking capability | unit |'), options);
  assert.deepEqual(only(findings, 3).map((f) => f.id), ['FR-LOGIN-1']);
});

test('[SW-FR-ROW-4] checkRows reports an FM row that does not start with If', () => {
  const findings = checkRows(doc('| FM-LOGIN-1 | When the upstream is down, the page shall show a retry message. | booking capability | e2e |'), options);
  assert.deepEqual(only(findings, 4).map((f) => f.id), ['FM-LOGIN-1']);
});

test('[SW-FR-ROW-4] checkRows reports a row that starts with If and has no then', () => {
  const findings = checkRows(doc('| FM-LOGIN-1 | If the upstream is down, the page shall show a retry message. | booking capability | e2e |'), options);
  assert.deepEqual(only(findings, 4).map((f) => f.id), ['FM-LOGIN-1']);
});

test('[SW-FR-ROW-4] checkRows reports an FR row that starts with If and has no then', () => {
  const findings = checkRows(doc('| FR-LOGIN-1 | If the form is empty, the page shall refuse it. | booking capability | e2e |'), options);
  assert.deepEqual(only(findings, 4).map((f) => f.id), ['FR-LOGIN-1']);
});

test('[SW-FR-ROW-4] checkRows reports a C row that starts with neither External. nor Limitation.', () => {
  const findings = checkRows(doc('| C-LOGIN-1 | The upstream service answers within ten seconds, so the page shall wait. | booking capability | review |'), options);
  assert.deepEqual(only(findings, 4).map((f) => f.id), ['C-LOGIN-1']);
});

test('[SW-FR-ROW-4] checkRows accepts a C row that starts with Limitation.', () => {
  const findings = checkRows(doc('| C-LOGIN-1 | Limitation. The page shall not show more than ten rows. | booking capability | review |'), options);
  assert.deepEqual(findings, []);
});

const capabilityCases = [
  ['a backtick', 'The page shall show the `title` field.'],
  ['a camelCase token', 'The page shall show the formTitle field.'],
  ['a dotted token', 'The page shall read config.json at start.'],
  ['a slash token', 'The page shall open the /login/start route.'],
  ['the vague word fast', 'The page shall load fast.'],
  ['the vague word quick', 'The page shall give a quick answer.'],
  ['the vague word user-friendly', 'The page shall be user-friendly.'],
  ['the vague word correctly', 'The page shall work correctly.'],
  ['the vague phrase as expected', 'The page shall behave as expected.'],
  ['the vague word appropriate', 'The page shall show an appropriate message.'],
];
for (const [what, requirement] of capabilityCases) {
  test(`[SW-FR-ROW-5] checkRows reports ${what} when capability is true`, () => {
    const row = `| FR-LOGIN-1 | ${requirement} | booking capability | e2e |`;
    assert.deepEqual(only(checkRows(doc(row), { ...options, capability: true }), 6).map((f) => f.id), ['FR-LOGIN-1']);
  });
  test(`[SW-FR-ROW-5] checkRows does not report ${what} when capability is false`, () => {
    const row = `| FR-LOGIN-1 | ${requirement} | booking capability | e2e |`;
    const findings = checkRows(doc(row), { ...options, capability: false });
    assert.deepEqual(only(findings, 6), []);
    assert.ok(findings.length === 0, 'a well-formed technical row has no finding at all');
  });
}

for (const [what, requirement] of [
  ['a version', 'The page shall meet WCAG 2.2 level AA.'],
  ['a decimal', 'The page shall answer within 2.5 seconds.'],
]) {
  test(`[SW-FR-ROW-5] checkRows does not report ${what} as a dotted token when capability is true`, () => {
    const row = `| FR-LOGIN-1 | ${requirement} | booking capability | e2e |`;
    assert.deepEqual(checkRows(doc(row), { ...options, capability: true }), []);
  });
}

test('[SW-FR-ROW-5] checkRows reports a dotted name between letters when capability is true', () => {
  const row = '| FR-LOGIN-1 | The page shall show user.name in the header. | booking capability | e2e |';
  assert.deepEqual(only(checkRows(doc(row), { ...options, capability: true }), 6).map((f) => f.id), ['FR-LOGIN-1']);
});

test('[SW-FR-ROW-6] checkRows warns about a row longer than rowLength', () => {
  const long = Array.from({ length: 60 }, (_, i) => `word${i}`).join(' ');
  const findings = checkRows(doc(`| FR-LOGIN-1 | The page shall show ${long}. | booking capability | e2e |`), { ...options, rowLength: 30 });
  const hits = only(findings, 12);
  assert.deepEqual(hits.map((f) => [f.id, f.severity]), [['FR-LOGIN-1', 'warning']]);
});

test('[SW-FR-ROW-6] checkRows does not warn about length for a short requirement, or when no rowLength is given', () => {
  const row = '| FR-LOGIN-1 | The page shall load. | booking capability | e2e |';
  assert.deepEqual(checkRows(doc(row), { ...options, rowLength: 30 }), []);
  const long = Array.from({ length: 60 }, (_, i) => `word${i}`).join(' ');
  const longRow = `| FR-LOGIN-1 | The page shall show ${long}. | booking capability | e2e |`;
  assert.deepEqual(checkRows(doc(longRow), { prefixes: ['LOGIN'], capability: false }), []);
});

test('[SW-FR-ROW-6] checkRows warns about an em dash and an en dash, one finding per line', () => {
  const findings = checkRows(
    doc('| FR-LOGIN-1 | The page shall load — at once. | booking capability | e2e |', '| FR-LOGIN-2 | The page shall open 1–2 tabs. | booking capability | e2e |'),
    options,
  );
  const hits = only(findings, 12);
  assert.deepEqual(hits.map((f) => [f.line, f.severity]), [[5, 'warning'], [6, 'warning']]);
});

for (const phrase of ['no check', 'anyone who', 'query string', 'token in', 'readable by', 'security']) {
  test(`[SW-FR-ROW-7] checkRows warns about the security phrase "${phrase}"`, () => {
    const row = `| FR-LOGIN-1 | The page shall show a message with ${phrase} included. | booking capability | e2e |`;
    const hits = only(checkRows(doc(row), options), 14);
    assert.deepEqual(hits.map((f) => [f.id, f.severity]), [['FR-LOGIN-1', 'warning']]);
  });
}

test('[SW-FR-ROW-7] checkRows gives no security warning for a row without those phrases', () => {
  assert.deepEqual(checkRows(doc(goodRows[0]), options), []);
});
