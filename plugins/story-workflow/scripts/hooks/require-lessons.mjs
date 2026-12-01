import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { guarded, isMain, runHook } from './common.mjs';

const REASON = 'End your last message with a line that starts with "Lessons:". Write one line per problem that will recur, or "Lessons: none".';

export function decide(input, ctx) {
  return guarded(input, ctx, ({ input: stop }) => {
    if (/^Lessons:/m.test(String(stop.response ?? ''))) return {};
    const id = String(stop.agentId ?? stop.sessionId ?? 'unknown').replace(/[^\w.-]/g, '_');
    const dir = join(ctx.home, '.story-workflow', 'lessons-blocked');
    const marker = join(dir, id);
    if (ctx.exists(marker)) return {};
    mkdirSync(dir, { recursive: true });
    writeFileSync(marker, `${ctx.now().toISOString()}\n`);
    return { decision: 'block', reason: REASON };
  });
}

if (isMain(import.meta.url)) await runHook(decide);
