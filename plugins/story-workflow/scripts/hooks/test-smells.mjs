import { matchesGlob } from '../lib/glob.mjs';
import { deny, guarded, isMain, readRepoProfile, runHook, toolArguments } from './common.mjs';

const WRITE_TOOLS = new Set(['edit', 'create', 'write', 'str_replace', 'str_replace_editor', 'apply_patch']);
const SMELL_OK = /\/\/\s*smell-ok:\s*\S/;
const SMELLS = [
  ['.only(', /\.only\(/],
  ['fit(', /(?:^|[^\w.])fit\(/],
  ['fdescribe(', /(?:^|[^\w.])fdescribe\(/],
  ['.skip(', /\.skip\(/],
  ['xit(', /(?:^|[^\w.])xit\(/],
  ['waitForTimeout(', /waitForTimeout\(/],
  ['sleep(', /(?:^|[^\w])sleep\(/],
  ['{ force: true }', /\{\s*force:\s*true\s*\}/],
  ['retries(', /\bretries\(/],
  ['expect.assertions(0)', /expect\.assertions\(\s*0\s*\)/],
];
const MOCK = /\b(?:jest|vi)\.mock\(\s*['"]([^'"]+)['"]/;

const CODE_EXTENSION = /\.(?:tsx?|jsx?|mjs|cjs)$/;
const stem = (path) => path.split(/[\\/]/).pop().replace(CODE_EXTENSION, '').replace(/\.(?:test|spec)$/, '');

function relativeTo(root, path) {
  const normal = String(path).replace(/\\/g, '/');
  const base = root.replace(/\\/g, '/').replace(/\/+$/, '');
  return normal.toLowerCase().startsWith(`${base.toLowerCase()}/`) ? normal.slice(base.length + 1) : normal;
}

function addedLines(args) {
  const next = args.new_str ?? args.new_string ?? args.file_text ?? args.content ?? '';
  const previous = new Map();
  for (const line of String(args.old_str ?? args.old_string ?? '').split(/\r?\n/)) previous.set(line, (previous.get(line) ?? 0) + 1);
  return String(next).split(/\r?\n/).filter((line) => {
    const count = previous.get(line) ?? 0;
    if (count > 0) previous.set(line, count - 1);
    return count === 0;
  });
}

function patchedFiles(patch) {
  const files = [];
  let current = null;
  for (const line of String(patch).split(/\r?\n/)) {
    const header = /^(?:\*\*\* (?:Add|Update) File: (.+)|\+\+\+ (?:b\/)?(.+?)(?:\t.*)?)$/.exec(line);
    if (header) {
      current = { path: (header[1] ?? header[2]).trim(), added: [] };
      files.push(current);
    } else if (current && line.startsWith('+') && !line.startsWith('+++')) {
      current.added.push(line.slice(1));
    }
  }
  return files;
}

function editsOf(call, args) {
  if (String(call.toolName).toLowerCase() === 'apply_patch') {
    const patch = typeof call.toolArgs === 'string' && Object.keys(args).length === 0 ? call.toolArgs : (args.input ?? args.patch ?? '');
    return patchedFiles(patch).map(({ path, added }) => ({ file: path, added }));
  }
  return [{ file: String(args.path ?? ''), added: addedLines(args) }];
}

function smellOf(line, file) {
  const found = SMELLS.find(([, pattern]) => pattern.test(line));
  if (found) return found[0];
  const mock = MOCK.exec(line);
  if (mock && stem(mock[1]) === stem(file)) return line.includes('vi.mock') ? 'vi.mock(' : 'jest.mock(';
  return null;
}

export function decide(input, ctx) {
  return guarded(input, ctx, async ({ input: call, repoRoot }) => {
    if (!WRITE_TOOLS.has(String(call.toolName).toLowerCase())) return {};
    const globs = ((await readRepoProfile(ctx, repoRoot))?.requirements['test-globs'] ?? '').split(',').map((g) => g.trim()).filter(Boolean);
    const reports = [];
    for (const { file, added } of editsOf(call, toolArguments(call))) {
      const relative = relativeTo(repoRoot, file);
      if (!globs.some((glob) => matchesGlob(glob, relative))) continue;
      const findings = [];
      for (const line of added) {
        if (SMELL_OK.test(line)) continue;
        const smell = smellOf(line, file);
        if (smell) findings.push(`${smell} in: ${line.trim()}`);
      }
      if (findings.length) reports.push(`This edit adds a test smell to ${relative}:\n${findings.join('\n')}`);
    }
    if (reports.length === 0) return {};
    return deny(`${reports.join('\n')}\nRemove it, or end the line with "// smell-ok: <reason>" when it is deliberate.`);
  });
}

if (isMain(import.meta.url)) await runHook(decide);
