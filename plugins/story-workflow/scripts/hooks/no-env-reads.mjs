import { deny, guarded, isMain, runHook, toolArguments } from './common.mjs';

const READ_TOOLS = new Set(['view', 'read', 'grep', 'rg', 'glob', 'search', 'find', 'bash', 'powershell', 'shell', 'str_replace_editor']);
const SHELLS = new Set(['bash', 'powershell', 'shell']);
const START = String.raw`(?:^|[\s"'\`\\/=:(])`;
const PATTERNS = [
  new RegExp(`${START}\\.env(?![A-Za-z0-9_-])`, 'i'),
  new RegExp(`${START}env_example(?![A-Za-z0-9_])`, 'i'),
  new RegExp(`${START}environments(?:[\\\\/\\s"']|$)`, 'i'),
];
const STATEMENT_SPLIT = /&&|\|\||;|\||\r?\n/;
const GIT_FILE_ONLY = /^\s*git\s+(?:-C\s+\S+\s+|-c\s+\S+\s+)*(?:add|commit|mv|rm)\b/;
const READS_CONTENT = /\$\(|`|<\(|\s(?:-F|--file)\b|\s<\s/;

const REASON =
  'This call reads or searches an environment file (.env, .env.*, env_example) or an environments folder. '
  + 'Do not read it; search a repo folder instead, work from the repo documentation, and ask the developer for a value if you need one.';

const strings = (value) => (typeof value === 'string' ? [value] : Object.values(value ?? {}).flatMap(strings));

// After removing the `&&` joins, any other shell operator or expansion could run or feed a read, so no exemption.
const SHELL_META = /[&|<>`$()]/;

const onlyStagesOrCommits = (command) =>
  !READS_CONTENT.test(command)
  && !SHELL_META.test(command.replaceAll('&&', ' '))
  && command.split(STATEMENT_SPLIT).filter((part) => part.trim()).every((part) => GIT_FILE_ONLY.test(part));

function isRead(call, args) {
  const tool = String(call.toolName).toLowerCase();
  if (!READ_TOOLS.has(tool)) return false;
  if (tool === 'str_replace_editor') return args.command === 'view';
  return !(SHELLS.has(tool) && typeof args.command === 'string' && onlyStagesOrCommits(args.command));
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
