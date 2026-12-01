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

test('[SW-FR-HOOK-3] denies when cwd differs from the repo root only in case and separators', async () => {
  const { ctx } = makeCtx({ cwd: 'c:/WORK/Widgets/src' });
  const result = await decide(preToolUse('view', { path: 'c:/WORK/Widgets/.env' }, 'c:/WORK/Widgets/src'), ctx);
  assert.ok(isDeny(result));
  assert.match(result.permissionDecisionReason, /search/i);
});
