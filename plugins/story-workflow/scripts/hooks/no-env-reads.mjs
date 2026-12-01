import { deny, guarded, isMain, runHook, toolArguments } from './common.mjs';

const READ_TOOLS = new Set(['view', 'read', 'grep', 'rg', 'glob', 'search', 'find', 'bash', 'powershell', 'shell', 'str_replace_editor']);
const SHELLS = new Set(['bash', 'powershell', 'shell']);
// Any character that cannot continue a longer file name (so `foo.env` is not matched, `{x,.env}` is).
const START = String.raw`(?:^|[^A-Za-z0-9_.-])`;
const PATTERNS = [
  new RegExp(`${START}\\.env(?![A-Za-z0-9_-])`, 'i'),
  new RegExp(`${START}env_example(?![A-Za-z0-9_])`, 'i'),
  new RegExp(`${START}environments(?:[\\\\/\\s"']|$)`, 'i'),
];
const STATEMENT_SPLIT = /&&|;|\r?\n/;
// Per verb, the flags that neither read a file, run a program nor print file content. Any other flag
// (-t, -C, -F, -v, --pathspec-from-file, -c ...) loses the exemption.
const SAFE_FLAGS = {
  add: new Set(['-A', '--all', '-u', '--update', '-f', '--force', '-n', '--dry-run']),
  commit: new Set(['-a', '--all', '-q', '--quiet']),
  rm: new Set(['--cached', '-r', '-f', '--force', '-q', '--quiet', '-n', '--dry-run']),
  mv: new Set(['-f', '--force', '-k', '-n', '--dry-run']),
};
const MESSAGE_FLAGS = new Set(['-m', '-am']);
// Outside the -m message, a word passes only when the shell cannot quote, escape, expand or glob it into a flag.
const PLAIN_WORD = /^[A-Za-z0-9._\/:=-]+$/;
// A message is one whole quoted string (no expansion inside), or a plain word that is not a flag.
const isSafeMessage = (word) =>
  /^"[^"]*"$|^'[^']*'$/.test(word) || (PLAIN_WORD.test(word) && !word.startsWith('-'));

const REASON =
  'This call reads or searches an environment file (.env, .env.*, env_example) or an environments folder. '
  + 'Do not read it; search a repo folder instead, work from the repo documentation, and ask the developer for a value if you need one.';

const strings = (value) => (typeof value === 'string' ? [value] : Object.values(value ?? {}).flatMap(strings));

// After removing the `&&` joins, any other shell operator or expansion could run or feed a read, so no exemption.
const SHELL_META = /[&|<>`$()]/;

const tokens = (statement) => statement.match(/"[^"]*"|'[^']*'|\S+/g) ?? [];

function isPlainGitStatement(statement) {
  const t = tokens(statement);
  let i = 0;
  if (t[i++] !== 'git') return false;
  if (t[i] === '-C') { // only changes the folder git runs in
    if (!PLAIN_WORD.test(t[i + 1] ?? '')) return false;
    i += 2;
  }
  const verb = t[i++];
  if (!Object.hasOwn(SAFE_FLAGS, verb)) return false;
  let pathsOnly = false;
  for (; i < t.length; i++) {
    const token = t[i];
    if (verb === 'commit' && !pathsOnly && MESSAGE_FLAGS.has(token)) {
      if (!isSafeMessage(t[i + 1] ?? '')) return false;
      i++;
      continue;
    }
    if (!PLAIN_WORD.test(token)) return false;
    if (pathsOnly || !token.startsWith('-')) continue;
    if (token === '--') pathsOnly = true;
    else if (!SAFE_FLAGS[verb].has(token)) return false;
  }
  return true;
}

const onlyStagesOrCommits = (command) =>
  !SHELL_META.test(command.replaceAll('&&', ' '))
  && command.split(STATEMENT_SPLIT).filter((part) => part.trim()).every(isPlainGitStatement);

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
