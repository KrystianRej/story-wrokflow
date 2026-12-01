import { deny, guarded, isMain, runHook, toolArguments } from './common.mjs';

const READ_TOOLS = new Set(['view', 'read', 'grep', 'glob', 'search', 'find', 'bash', 'powershell', 'shell']);
const START = String.raw`(?:^|[\s"'\`\\/=:(])`;
const PATTERNS = [
  new RegExp(`${START}\\.env(?![A-Za-z0-9_-])`, 'i'),
  new RegExp(`${START}env_example(?![A-Za-z0-9_])`, 'i'),
  new RegExp(`${START}environments(?:[\\\\/\\s"']|$)`, 'i'),
];

const REASON =
  'This call reads or searches an environment file (.env, .env.*, env_example) or an environments folder. '
  + 'Do not read them or search them; work from the repo documentation and ask the developer for a value if you need one.';

const strings = (value) => (typeof value === 'string' ? [value] : Object.values(value ?? {}).flatMap(strings));

export function decide(input, ctx) {
  return guarded(input, ctx, ({ input: call }) => {
    if (!READ_TOOLS.has(String(call.toolName).toLowerCase())) return {};
    const hit = strings(toolArguments(call)).some((text) => PATTERNS.some((pattern) => pattern.test(text)));
    return hit ? deny(REASON) : {};
  });
}

if (isMain(import.meta.url)) await runHook(decide);
