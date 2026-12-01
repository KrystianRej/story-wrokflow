import { deny, guarded, isMain, runHook, toolArguments } from './common.mjs';

const READ_TOOLS = new Set(['view', 'read', 'grep', 'rg', 'glob', 'search', 'find', 'bash', 'powershell', 'shell', 'str_replace_editor']);
// Any character that cannot continue a longer file name (so `foo.env` is not matched, `{x,.env}` is).
const START = String.raw`(?:^|[^A-Za-z0-9_.-])`;
const PATTERNS = [
  new RegExp(`${START}\\.env(?![A-Za-z0-9_-])`, 'i'),
  new RegExp(`${START}env_example(?![A-Za-z0-9_])`, 'i'),
  new RegExp(`${START}environments(?:[\\\\/\\s"']|$)`, 'i'),
];

const REASON =
  'This call reads or searches an environment file (.env, .env.*, env_example) or an environments folder. '
  + 'Do not read it; search a repo folder instead, work from the repo documentation, and ask the developer for a value if you need one.';

const strings = (value) => (typeof value === 'string' ? [value] : Object.values(value ?? {}).flatMap(strings));

// Every shell call that names such a path is denied, git included: a shell can turn any argument into a read.
function isRead(call, args) {
  const tool = String(call.toolName).toLowerCase();
  if (!READ_TOOLS.has(tool)) return false;
  if (tool === 'str_replace_editor') return args.command === 'view';
  return true;
}

export function decide(input, ctx) {
  return guarded(input, ctx, ({ input: call }) => {
    const args = toolArguments(call);
    if (!isRead(call, args)) return {};
    const hit = strings(args).some((text) => PATTERNS.some((pattern) => pattern.test(text)));
    return hit ? deny(REASON) : {};
  });
}

if (isMain(import.meta.url)) await runHook(decide);
