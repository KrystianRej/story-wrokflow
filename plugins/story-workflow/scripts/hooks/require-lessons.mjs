import { mkdirSync, readdirSync, statSync, unlinkSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { guarded, isMain, runHook } from './common.mjs';

const REASON = 'End your last message with a line that starts with "Lessons:". Write one line per problem that will recur, or "Lessons: none".';
const MARKER_LIFETIME_MS = 24 * 60 * 60 * 1000;

function removeOldMarkers(dir, now) {
  for (const name of readdirSync(dir)) {
    try {
      if (now - statSync(join(dir, name)).mtimeMs > MARKER_LIFETIME_MS) unlinkSync(join(dir, name));
    } catch {
      // a marker another hook removed in the meantime
    }
  }
}

export function decide(input, ctx) {
  return guarded(input, ctx, ({ input: stop }) => {
    if (/^Lessons:/m.test(String(stop.response ?? ''))) return {};
    if (!stop.agentId) return {};
    const dir = join(ctx.home, '.story-workflow', 'lessons-blocked');
    mkdirSync(dir, { recursive: true });
    removeOldMarkers(dir, ctx.now().getTime());
    const marker = join(dir, String(stop.agentId).replace(/[^\w.-]/g, '_'));
    if (ctx.exists(marker)) return {};
    writeFileSync(marker, `${ctx.now().toISOString()}\n`);
    return { decision: 'block', reason: REASON };
  });
}

if (isMain(import.meta.url)) await runHook(decide);
