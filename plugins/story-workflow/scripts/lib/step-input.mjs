import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { readConfig } from './config.mjs';
import { findFiles } from './glob.mjs';
import { parseLedger } from './ledger.mjs';
import { parseProfile } from './profile.mjs';
import { parseRows } from './rows.mjs';
import { parseState } from './state.mjs';
import { lockViolationsFor, repoPaths } from '../lock-check.mjs';

const readUtf8 = (path) => readFile(path, 'utf8');

export const readTextOrNull = (path) => readUtf8(path).catch(() => null);

const splitList = (value) => String(value ?? '').split(',').map((part) => part.trim()).filter(Boolean);
const folderName = (path) => String(path).replace(/[\\/]+$/, '').split(/[\\/]/).pop();

async function capabilityRows({ paths, home }) {
  const { docsRepoPath } = await readConfig({ home, readFile: readUtf8 });
  if (!docsRepoPath) return [];
  const rows = new Map();
  for (const [name, path] of Object.entries(paths)) {
    const text = await readTextOrNull(join(docsRepoPath, 'workflow', 'profiles', `${name}.md`));
    const requirements = text ? parseProfile(text).requirements : {};
    const repoName = requirements['capability-repo'];
    const root = !repoName || repoName === 'this repo' ? path : (paths[repoName] ?? (folderName(docsRepoPath) === repoName ? docsRepoPath : null));
    if (!root) continue;
    for (const pattern of splitList(requirements['capability-files'])) {
      for (const file of await findFiles({ pattern, cwd: root })) {
        for (const row of parseRows((await readTextOrNull(join(root, file))) ?? '')) rows.set(`${row.id}\0${row.text}`, row);
      }
    }
  }
  return [...rows.values()];
}

// Reads state.md, ledger.md and approved-ac.md of a working folder and everything checkStep needs from the repos.
export async function loadStepInput({ workFolder, home }) {
  const state = parseState((await readTextOrNull(join(workFolder, 'state.md'))) ?? '');
  const ledger = parseLedger((await readTextOrNull(join(workFolder, 'ledger.md'))) ?? '');
  const approvedAc = parseRows((await readTextOrNull(join(workFolder, 'approved-ac.md'))) ?? '').filter((row) => row.id !== '');
  const paths = repoPaths(state);
  return {
    state,
    ledger,
    approvedAc,
    capabilityRows: approvedAc.length ? await capabilityRows({ paths, home }) : [],
    lockViolations: await lockViolationsFor({ ledger, paths }),
  };
}
