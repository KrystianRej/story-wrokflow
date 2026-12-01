import { homedir } from 'node:os';
import { pathToFileURL } from 'node:url';
import { loadStepInput } from './lib/step-input.mjs';

const splitList = (value) => String(value ?? '').split(',').map((part) => part.trim()).filter(Boolean);
const sameText = (a, b) => String(a).replace(/\s+/g, ' ').trim() === String(b).replace(/\s+/g, ' ').trim();

function understand(state) {
  const problems = [];
  if (splitList(state.repos).length === 0) problems.push('state.md: repos is empty or missing');
  else if (String(state.repos).includes('<')) problems.push('state.md: repos still holds a template placeholder (<...>)');
  if (state.parts === undefined) problems.push('state.md: parts is missing');
  else if (String(state.parts).includes('<')) problems.push('state.md: parts still holds a template placeholder (<...>)');
  return problems;
}

function approvals(state, ledger) {
  const approved = new Set(ledger.approval.map((a) => a.part));
  return ['acceptance-criteria', 'design-doc']
    .filter((part) => splitList(state.parts).includes(part) && !approved.has(part))
    .map((part) => `parts lists ${part} but the ledger has no "approval: ${part}" line`);
}

function rulesHaveReds(ledger) {
  return ledger.ruleRow
    .filter((rule) => !ledger.red.some((red) => red.row === rule.row && red.repo === rule.repo))
    .map((rule) => `rule-row ${rule.row} in ${rule.repo} has no red line in the ledger`);
}

function noLockViolations(violations) {
  return violations.map((v) => `${v.testFile} (${v.repo}) changed since its red${v.reason ? `: ${v.reason}` : `: ${v.removed.length} assertion lines removed, ${v.added.length} added`}`);
}

function approvedRowsMatch(approvedAc, capabilityRows) {
  const problems = [];
  for (const row of approvedAc) {
    if (/^AC-\d+$/.test(row.id)) {
      problems.push(`approved row ${row.id} still has a draft ID, give it its capability ID`);
      continue;
    }
    const capabilityRow = capabilityRows.find((c) => c.id === row.id);
    if (!capabilityRow) problems.push(`approved row ${row.id} has no row with that ID in the capability file`);
    else if (!sameText(row.text, capabilityRow.text)) problems.push(`approved row ${row.id} differs from the capability file's row with that ID`);
  }
  return problems;
}

function greensForReds(ledger) {
  return ledger.red
    .filter((red) => !ledger.green.some((green) => green.row === red.row && green.repo === red.repo))
    .map((red) => `red for ${red.row} in ${red.repo} has no green line in the ledger`);
}

const STEP_CHECKS = {
  understand: ({ state }) => understand(state),
  requirements: ({ state, ledger }) => (state.hotfix === 'yes' ? [] : approvals(state, ledger)),
  build: ({ ledger, lockViolations, approvedAc, capabilityRows }) => [
    ...rulesHaveReds(ledger),
    ...noLockViolations(lockViolations),
    ...approvedRowsMatch(approvedAc, capabilityRows),
  ],
  prove: ({ ledger }) => greensForReds(ledger),
  ship: ({ approvedAc, capabilityRows }) => approvedRowsMatch(approvedAc, capabilityRows),
};

export const STEPS = Object.keys(STEP_CHECKS);

export function checkStep({ step, state = {}, ledger, approvedAc = [], capabilityRows = [], lockViolations = [] } = {}) {
  if (!Object.hasOwn(STEP_CHECKS, step)) {
    return { ok: false, problems: [`unknown step "${step}": use one of ${STEPS.join(', ')}`] };
  }
  const problems = STEP_CHECKS[step]({ state, ledger, approvedAc, capabilityRows, lockViolations });
  return { ok: problems.length === 0, problems };
}

function flag(args, name) {
  const at = args.indexOf(name);
  return at >= 0 ? args[at + 1] : undefined;
}

async function main(args) {
  const step = flag(args, '--step');
  const workFolder = flag(args, '--work');
  if (!step || !workFolder) {
    console.error('usage: check-step.mjs --step <understand|requirements|build|prove|ship> --work <folder>');
    return 2;
  }
  const result = checkStep({ step, ...(await loadStepInput({ workFolder, home: homedir() })) });
  for (const problem of result.problems) console.log(problem);
  return result.ok ? 0 : 1;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  process.exitCode = await main(process.argv.slice(2)).catch((error) => {
    console.error(error.message);
    return 2;
  });
}
