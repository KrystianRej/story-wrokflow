import { test } from 'node:test';
import assert from 'node:assert/strict';
import { decide } from './no-env-reads.mjs';
import { makeCtx, preToolUse, isDeny } from '../test-support/hook-ctx.mjs';

// Payload (hooks reference, preToolUse, camelCase): { sessionId, timestamp, cwd, toolName, toolArgs }.
// toolArgs shapes assumed per tool: view { path }, grep { pattern, path }, glob { pattern, path }, bash and
// powershell { command }. Deny output: { permissionDecision: 'deny', permissionDecisionReason }.
const REPO = 'C:\\work\\widgets';

const denied = [
  ['a view of .env', 'view', { path: `${REPO}\\.env` }],
  ['a view of .env.local', 'view', { path: `${REPO}\\apps\\web\\.env.local` }],
  ['a view of .env.example', 'view', { path: `${REPO}\\.env.example` }],
  ['a view of .ENV with other case', 'view', { path: `${REPO}\\.ENV` }],
  ['a view of env_example', 'view', { path: `${REPO}\\env_example` }],
  ['a view inside a folder called environments', 'view', { path: `${REPO}\\src\\environments\\environment.prod.ts` }],
  ['a deep environments folder with forward slashes', 'view', { path: 'C:/work/widgets/apps/web/src/environments/dev.ts' }],
  ['a relative path to an environments folder', 'view', { path: 'src\\environments\\dev.ts' }],
  ['a grep of .env files by path', 'grep', { pattern: 'SECRET', path: `${REPO}\\.env.production` }],
  ['a grep inside the environments folder', 'grep', { pattern: 'url', path: `${REPO}\\src\\environments` }],
  ['a glob for .env files', 'glob', { pattern: '**/.env*' }],
  ['a bash cat of .env', 'bash', { command: 'cat .env' }],
  ['a bash cat of a nested .env.local', 'bash', { command: 'cat apps/web/.env.local | head' }],
  ['a powershell Get-Content of .env', 'powershell', { command: 'Get-Content .\\.env' }],
  ['a powershell type of env_example', 'powershell', { command: 'type env_example' }],
  ['a powershell listing of the environments folder', 'powershell', { command: 'Get-ChildItem src\\environments -Recurse' }],
  ['a bash grep through environments', 'bash', { command: 'grep -r token src/environments/' }],
];
assert.ok(denied.length > 0);

for (const [title, toolName, toolArgs] of denied) {
  test(`[SW-FR-HOOK-3] denies ${title}`, async () => {
    const { ctx } = makeCtx();
    const result = await decide(preToolUse(toolName, toolArgs), ctx);
    assert.ok(isDeny(result), `denied: ${JSON.stringify(result)}`);
    assert.match(result.permissionDecisionReason, /search/i);
    assert.match(result.permissionDecisionReason, /folder/i);
  });
}

test('[SW-FR-HOOK-3] reads toolArgs that arrive as a JSON string', async () => {
  const { ctx } = makeCtx();
  const result = await decide(preToolUse('view', JSON.stringify({ path: `${REPO}\\.env` })), ctx);
  assert.ok(isDeny(result));
  assert.match(result.permissionDecisionReason, /search/i);
});

const allowed = [
  ['a view of environment.ts (singular)', 'view', { path: `${REPO}\\src\\environment.ts` }],
  ['a view of a file that only mentions environments in its name', 'view', { path: `${REPO}\\docs\\environments-guide.md` }],
  ['a view of an ordinary source file', 'view', { path: `${REPO}\\src\\app.ts` }],
  ['a bash git status', 'bash', { command: 'git status' }],
  ['a grep in src', 'grep', { pattern: 'login', path: `${REPO}\\src` }],
  ['a powershell listing of src', 'powershell', { command: 'Get-ChildItem src -Recurse' }],
];
for (const [title, toolName, toolArgs] of allowed) {
  test(`[SW-FR-HOOK-3] lets through ${title}`, async () => {
    const { ctx } = makeCtx();
    assert.deepEqual(await decide(preToolUse(toolName, toolArgs), ctx), {});
  });
}

for (const [title, toolName, toolArgs] of [
  ['an rg search of .env files', 'rg', { pattern: 'SECRET', path: `${REPO}\\.env.production` }],
  ['an rg search inside the environments folder', 'rg', { pattern: 'url', path: `${REPO}\\src\\environments` }],
  ['a str_replace_editor view of .env', 'str_replace_editor', { command: 'view', path: `${REPO}\\.env` }],
  ['a str_replace_editor view of an environments file', 'str_replace_editor', { command: 'view', path: `${REPO}\\src\\environments\\dev.ts` }],
  ['a git add chained with a cat of .env', 'bash', { command: 'git add . && cat .env' }],
  ['a git commit that reads its message from .env', 'bash', { command: 'git commit -F .env' }],
  ['a git commit that substitutes the output of a cat of .env', 'bash', { command: 'git commit -m "$(cat .env)"' }],
  ['a git add with a background cat of .env after a single ampersand', 'bash', { command: 'git add . & cat .env' }],
  ['a git add that redirects .env into another file', 'bash', { command: 'git add x > out.txt < .env' }],
  ['a git add piped into a read of .env', 'powershell', { command: 'git add . | Get-Content .env' }],
  ['a git add whose arguments come from a variable', 'bash', { command: 'git add $F .env' }],
  ['a git commit that takes its template from .env', 'bash', { command: 'git commit -t .env' }],
  ['a git commit with a long template option naming .env', 'bash', { command: 'git commit --template=.env' }],
  ['a git add that reads its pathspecs from .env', 'bash', { command: 'git add --pathspec-from-file=.env' }],
  ['a git commit with a config override before the verb', 'bash', { command: 'git -c core.pager=cat commit -m x .env' }],
  ['a git commit that reuses a message and names .env', 'bash', { command: 'git commit -C HEAD .env' }],
  ['a git commit with a quoted -F flag', 'bash', { command: 'git commit "-F" .env' }],
  ['a git commit with a flag quoted in the middle', 'bash', { command: 'git commit -"F" .env' }],
  ['a git add with a backslash-escaped option', 'bash', { command: 'git add \\-\\-pathspec-from-file=.env' }],
  ['a verbose dry-run commit that prints the staged diff of .env', 'bash', { command: 'git commit -v --dry-run .env' }],
  ['a git commit whose flag comes from brace expansion', 'bash', { command: 'git commit {-F,.env}' }],
  ['a git add whose path is a glob', 'bash', { command: 'git add -- ?-F .env' }],
  ['a git add with a backslash inside a word', 'bash', { command: 'git add x\\ -F .env' }],
  ['a PowerShell array that turns into -F and .env', 'powershell', { command: 'git commit -F,.env' }],
  ['a cat of .env inside braces', 'bash', { command: 'cat {x,.env}' }],
  ['a git commit whose message expands into a -F flag', 'bash', { command: 'git commit -m {x,-F} .env' }],
  ['a git commit whose message is a flag', 'bash', { command: 'git commit -m -F .env' }],
  ['a git add of .env', 'bash', { command: 'git add .env' }],
  ['a git rm of an .env file', 'bash', { command: 'git rm --cached .env.local' }],
  ['a git mv of env_example', 'powershell', { command: 'git mv env_example env.sample' }],
  ['a git add of an environments folder', 'bash', { command: 'git add src/environments/' }],
  ['a git commit naming an environments path', 'bash', { command: 'git commit -m "drop environments" -- src/environments/dev.ts' }],
  ['a chained git add and git commit', 'bash', { command: 'git add .env && git commit -m "x"' }],
  ['a git call with -C before the verb', 'bash', { command: 'git -C C:/work/widgets add .env' }],
]) {
  test(`[SW-FR-HOOK-3] denies ${title}`, async () => {
    const { ctx } = makeCtx();
    const result = await decide(preToolUse(toolName, toolArgs), ctx);
    assert.ok(isDeny(result), `denied: ${JSON.stringify(result)}`);
  });
}

for (const [title, toolName, toolArgs] of [
  ['a git add of an ordinary path', 'bash', { command: 'git add src/app.ts' }],
  ['a str_replace_editor edit of a file named .env', 'str_replace_editor', { command: 'str_replace', path: `${REPO}\\.env`, old_str: 'a', new_str: 'b' }],
]) {
  test(`[SW-FR-HOOK-3] lets through ${title}`, async () => {
    const { ctx } = makeCtx();
    assert.deepEqual(await decide(preToolUse(toolName, toolArgs), ctx), {});
  });
}

test('[SW-FR-HOOK-3] the reason tells the agent to search a repo folder instead', async () => {
  const { ctx } = makeCtx();
  const result = await decide(preToolUse('view', { path: `${REPO}\\.env` }), ctx);
  assert.match(result.permissionDecisionReason, /search a repo folder instead/i);
});

test('[SW-FR-HOOK-3] denies when cwd differs from the repo root only in case and separators', async () => {
  const { ctx } = makeCtx({ cwd: 'c:/WORK/Widgets/src' });
  const result = await decide(preToolUse('view', { path: 'c:/WORK/Widgets/.env' }, 'c:/WORK/Widgets/src'), ctx);
  assert.ok(isDeny(result));
  assert.match(result.permissionDecisionReason, /search/i);
});
