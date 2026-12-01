import { test } from 'node:test';
import assert from 'node:assert/strict';
import { assertionLines } from './assertions.mjs';

test('[SW-FR-LOCK-3] assertionLines returns only the trimmed lines that hold an assertion marker, in order', () => {
  const source = [
    "import { login } from './login';",
    "describe('login', () => {",
    "  it('refuses', async () => {",
    '    const result = await login("a", "b");',
    '      expect(result.ok).toBe(false);',
    '    assert.equal(result.code, 401);',
    '    assert(result);',
    '    result.should.exist;',
    '    expect(result.body).toEqual({ a: 1 });',
    '    expect(result.text).toMatch(/denied/);',
    "    await expect(login()).rejects.toThrow('x');",
    '    expect(spy).toHaveBeenCalled();',
    '    // a helper that logs',
    '    console.log(result);',
    '  });',
    '});',
  ].join('\n');
  assert.deepEqual(assertionLines(source), [
    'expect(result.ok).toBe(false);',
    'assert.equal(result.code, 401);',
    'assert(result);',
    'result.should.exist;',
    'expect(result.body).toEqual({ a: 1 });',
    'expect(result.text).toMatch(/denied/);',
    "await expect(login()).rejects.toThrow('x');",
    'expect(spy).toHaveBeenCalled();',
  ]);
});

test('[SW-FR-LOCK-3] assertionLines ignores a source with no assertion marker', () => {
  assert.deepEqual(assertionLines("const a = 1;\nawait page.click('#go');\n// setup only\n"), []);
});

test('[SW-FR-LOCK-3] assertionLines of an empty source is an empty list', () => {
  assert.deepEqual(assertionLines(''), []);
});

test('[SW-FR-LOCK-3] assertionLines trims CRLF line ends and tabs', () => {
  assert.deepEqual(assertionLines('\t\texpect(a).toBe(1);\r\nconst b = 2;\r\n  assert.ok(b);\r\n'), ['expect(a).toBe(1);', 'assert.ok(b);']);
});

test('[SW-FR-LOCK-3] assertionLines keeps a continuation line that holds only a matcher', () => {
  assert.deepEqual(assertionLines('expect(\n  value,\n)\n  .toEqual({ a: 1 });'), ['expect(', '.toEqual({ a: 1 });']);
});
