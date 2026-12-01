import { readFile } from 'node:fs/promises';
import { homedir } from 'node:os';
import { isAbsolute, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { readConfig } from './lib/config.mjs';
import { matchesGlob } from './lib/glob.mjs';
import { parseProfile } from './lib/profile.mjs';
import { isSeparator, splitCells } from './lib/rows.mjs';

const HEADER = ['ID', 'Requirement', 'Source', 'Proof'];
const ID_FORMAT = /^(FR|FM|I|NFR|C)-([A-Za-z0-9]+)-(\d+)$/;
const NFR_FAMILY_FORMAT = /^NFR-([A-Z]+)-([A-Za-z0-9]+)-(\d+)$/;
const VAGUE = /\b(fast|quick|user-friendly|correctly|as expected|appropriate)\b/i;
const TECHNICAL_TOKENS = [/`/, /\b[a-z]+[A-Z]\w*/, /[A-Za-z]\.[A-Za-z]/,/\S*\/\S+/];
const SECURITY_PHRASES = ['no check', 'anyone who', 'query string', 'token in', 'readable by', 'security'];

const isHeader = (cells) => cells.length === HEADER.length && HEADER.every((name, i) => cells[i] === name);

function* tableRows(lines) {
  let inRowTable = false;
  for (let i = 0; i < lines.length; i++) {
    if (!lines[i].trim().startsWith('|')) {
      inRowTable = false;
      continue;
    }
    const cells = splitCells(lines[i]);
    if (isHeader(cells)) inRowTable = true;
    else if (inRowTable && !isSeparator(cells)) yield { line: i + 1, cells };
  }
}

function idPrefix(id) {
  const typed = ID_FORMAT.exec(id);
  if (typed) return { type: typed[1], prefix: typed[1] === 'NFR' && /^[A-Z]+$/.test(typed[2]) ? null : typed[2] };
  if (/^C-\d+$/.test(id)) return { type: 'C', prefix: null };
  const family = NFR_FAMILY_FORMAT.exec(id);
  return family ? { type: 'NFR', prefix: family[2] } : null;
}

function checkId(id, seen, prefixes) {
  const parsed = idPrefix(id);
  if (!parsed) return `ID "${id}" is not <TYPE>-<PREFIX>-<n> (TYPE one of FR, FM, I, NFR, C), C-<n>, NFR-<FAMILY>-<n> or NFR-<FAMILY>-<PREFIX>-<n>`;
  if (prefixes && parsed.prefix && !prefixes.includes(parsed.prefix)) return `ID "${id}" has a PREFIX that is not one of ${prefixes.join(', ')}`;
  if (seen.has(id)) return `ID "${id}" appears twice (first at line ${seen.get(id)})`;
  return null;
}

function checkShape(type, text) {
  const problems = [];
  const shalls = text.match(/\bshall\b/gi)?.length ?? 0;
  if (shalls !== 1) problems.push([3, `the requirement has ${shalls} "shall", it needs exactly one`]);
  const startsWithIf = /^If\b/.test(text);
  if (type === 'FM' && !startsWithIf) problems.push([4, 'an FM row starts with "If"']);
  if (startsWithIf && !/\bthen\b/i.test(text)) problems.push([4, 'a row that starts with "If" needs a "then"']);
  if (type === 'C' && !/^(External|Limitation)\./.test(text)) problems.push([4, 'a C row starts with "External." or "Limitation."']);
  return problems;
}

function checkCapability(text) {
  if (TECHNICAL_TOKENS.some((pattern) => pattern.test(text))) return 'a capability row names no technical token (backtick, camelCase, dotted or slash name)';
  const vague = VAGUE.exec(text);
  return vague ? `a capability row avoids the vague word "${vague[0]}"` : null;
}

export function checkRows(markdown, { prefixes, rowLength, capability } = {}) {
  const findings = [];
  const seen = new Map();
  const lines = String(markdown).split(/\r?\n/);
  for (const { line, cells } of tableRows(lines)) {
    const id = cells[0];
    const report = (check, message, severity = 'error') => findings.push({ line, id, check, message, severity });
    if (cells.length !== HEADER.length) {
      report(1, `the row has ${cells.length} cells, it needs exactly 4`);
      continue;
    }
    const text = cells[1];
    const idProblem = checkId(id, seen, prefixes);
    if (idProblem) report(2, idProblem);
    if (!seen.has(id)) seen.set(id, line);
    const type = idPrefix(id)?.type ?? null;
    for (const [check, message] of checkShape(type, text)) report(check, message);
    if (capability) {
      const problem = checkCapability(text);
      if (problem) report(6, problem);
    }
    if (rowLength && text.length > rowLength) report(12, `the requirement is ${text.length} characters, longer than ${rowLength}`, 'warning');
    if (/[–—]/.test(text)) report(12, 'the requirement has an em or en dash', 'warning');
    const phrase = SECURITY_PHRASES.find((p) => text.toLowerCase().includes(p));
    if (phrase) report(14, `the requirement has the security phrase "${phrase}"`, 'warning');
  }
  return findings;
}

const splitList = (value) => String(value ?? '').split(',').map((part) => part.trim()).filter(Boolean);

// Runs checkRows on one file with the prefixes, row length and capability setting of the repo profile.
export async function checkRowFile({ repoPath, profilePath, file }) {
  const requirements = parseProfile(await readFile(profilePath, 'utf8')).requirements;
  const absolute = isAbsolute(file) ? file : join(repoPath, file);
  const root = repoPath.replace(/\\/g, '/').replace(/\/+$/, '');
  const relative = absolute.replace(/\\/g, '/').slice(root.length + 1);
  const rowLength = Number.parseInt(requirements['row-length'], 10);
  return checkRows(await readFile(absolute, 'utf8'), {
    prefixes: splitList(requirements.prefixes),
    rowLength: Number.isFinite(rowLength) ? rowLength : undefined,
    capability: splitList(requirements['capability-files']).some((glob) => matchesGlob(glob, relative)),
  });
}

function flag(args, name) {
  const at = args.indexOf(name);
  return at >= 0 ? args[at + 1] : undefined;
}

async function main(args) {
  const repoPath = flag(args, '--repo');
  const file = flag(args, '--file');
  if (!repoPath || !file) {
    console.error('usage: row-check.mjs --repo <path> --file <path> [--profile <path>]');
    return 2;
  }
  let profilePath = flag(args, '--profile');
  if (!profilePath) {
    const { docsRepoPath } = await readConfig({ home: homedir(), readFile: (path) => readFile(path, 'utf8') });
    profilePath = join(docsRepoPath ?? '', 'workflow', 'profiles', `${repoPath.replace(/[\\/]+$/, '').split(/[\\/]/).pop()}.md`);
  }
  const findings = await checkRowFile({ repoPath, profilePath, file });
  for (const f of findings) console.log(`${file}:${f.line}: ${f.severity} check ${f.check} ${f.id}: ${f.message}`);
  return findings.some((f) => f.severity === 'error') ? 1 : 0;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  process.exitCode = await main(process.argv.slice(2)).catch((error) => {
    console.error(error.message);
    return 2;
  });
}
