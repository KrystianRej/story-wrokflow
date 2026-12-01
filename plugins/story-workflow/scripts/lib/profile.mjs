const SECTIONS = {
  Commands: { prop: 'commands', map: true },
  Requirements: { prop: 'requirements', map: true },
  'Flagged paths': { prop: 'flaggedPaths' },
  'Repo skills by step': { prop: 'repoSkills' },
  'PRs and commits': { prop: 'prs', map: true },
  'Lessons for this repo': { prop: 'lessons' },
};

function cells(line) {
  return line
    .trim()
    .replace(/^\|/, '')
    .replace(/\|$/, '')
    .split('|')
    .map((cell) => cell.replace(/`/g, '').trim());
}

const isRule = (row) => row.every((cell) => /^:?-+:?$/.test(cell));

function parseTable(lines) {
  const table = lines.filter((line) => line.trim().startsWith('|')).map(cells);
  if (table.length === 0) return [];
  const [header, ...body] = table;
  return body
    .filter((row) => !isRule(row))
    .map((row) => Object.fromEntries(header.map((name, i) => [name, row[i] ?? ''])));
}

export function parseProfile(markdown) {
  const profile = { commands: {}, requirements: {}, flaggedPaths: [], repoSkills: [], prs: {}, lessons: [] };
  for (const chunk of String(markdown).split(/^(?=## )/m)) {
    const lines = chunk.split(/\r?\n/);
    const heading = /^## (.+?)\s*$/.exec(lines[0]);
    const section = heading && SECTIONS[heading[1]];
    if (!section) continue;
    const rows = parseTable(lines.slice(1));
    profile[section.prop] = section.map
      ? Object.fromEntries(rows.map((row) => Object.values(row).slice(0, 2)))
      : rows;
  }
  return profile;
}

const splitList = (value) => String(value ?? '').split(',').map((part) => part.trim()).filter(Boolean);

function collectEntries(profile) {
  const entries = [];
  const add = (section, value) => splitList(value).forEach((v) => entries.push({ section, value: v }));
  for (const key of ['index', 'row-files', 'test-globs']) add(`Requirements ${key}`, profile.requirements[key]);
  for (const row of profile.flaggedPaths) add('Flagged paths', row.Paths);
  for (const row of profile.repoSkills) add('Repo skills by step', row.Paths);
  add('PRs and commits pr-template', profile.prs['pr-template']);
  return entries;
}

export async function staleEntries(profile, { repoRoot, exists, glob }) {
  const stale = [];
  for (const entry of collectEntries(profile)) {
    const isGlob = /[*?[{]/.test(entry.value);
    const found = isGlob
      ? (await glob({ pattern: entry.value, cwd: repoRoot })).length > 0
      : Boolean(await exists(`${repoRoot}/${entry.value}`));
    if (!found) stale.push({ ...entry, why: isGlob ? 'the glob matches no file' : 'the file does not exist' });
  }
  return stale;
}
