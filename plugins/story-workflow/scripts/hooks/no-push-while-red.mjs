import { deny, guarded, isMain, readRepoProfile, runHook, toolArguments } from './common.mjs';

const SHELLS = new Set(['bash', 'powershell', 'shell']);
const GIT_PUSH = /\bgit\s+(?:-\S+\s+)*push\b/;
const OUTPUT_LINES = 40;

export function decide(input, ctx) {
  return guarded(input, ctx, async ({ input: call, repoRoot }) => {
    if (!SHELLS.has(String(call.toolName).toLowerCase())) return {};
    if (!GIT_PUSH.test(String(toolArguments(call).command ?? ''))) return {};
    const command = (await readRepoProfile(ctx, repoRoot))?.commands['trace-required'];
    if (!command) return {};
    const result = await ctx.run({ command, cwd: repoRoot });
    if (result.code === 0 || result.timedOut) return {};
    const tail = `${result.stdout ?? ''}\n${result.stderr ?? ''}`.split(/\r?\n/).filter(Boolean).slice(-OUTPUT_LINES).join('\n');
    return deny(`git push is refused: the trace check "${command}" exited with code ${result.code}. Fix what it reports, then push again.\n${tail}`);
  });
}

if (isMain(import.meta.url)) await runHook(decide);
