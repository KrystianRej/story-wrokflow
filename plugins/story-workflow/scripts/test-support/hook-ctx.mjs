// Shared fakes for the hook tests. Not a test file.
export const HOME = 'C:\\Users\\dev';
export const REPO = 'C:\\work\\widgets';
export const DOCS = 'D:\\docs';

const norm = (p) => String(p).replace(/\\/g, '/').toLowerCase();

export function profileMarkdown({ traceRequired, testGlobs = '`**/*.test.ts`, `**/*.spec.ts`' } = {}) {
  const commands = traceRequired ? `| trace-required | ${traceRequired} |\n` : '';
  return [
    '# Profile: widgets',
    '',
    '## Commands',
    '',
    '| Name | Command |',
    '| --- | --- |',
    '| install | npm ci |',
    commands.trimEnd(),
    '',
    '## Requirements',
    '',
    '| Key | Value |',
    '| --- | --- |',
    `| test-globs | ${testGlobs} |`,
    '',
  ].join('\n');
}

// files: extra { path: text } entries. active: false leaves active.json missing. profile: false leaves the profile missing.
export function makeCtx({ cwd = `${REPO}\\src`, active = true, repos = [REPO], profile = profileMarkdown(), files = {}, run, now = () => new Date('2026-01-02T03:04:05.000Z') } = {}) {
  const map = new Map();
  map.set(norm(`${HOME}\\.story-workflow\\config.json`), JSON.stringify({ docsRepoPath: DOCS, workRoot: `${HOME}\\.story-workflow\\work` }));
  if (active) {
    map.set(norm(`${HOME}\\.story-workflow\\active.json`), JSON.stringify({ workItem: '1234', repos, since: '2026-01-02T00:00:00.000Z' }));
  }
  if (profile !== false) map.set(norm(`${DOCS}\\workflow\\profiles\\widgets.md`), profile);
  for (const [path, text] of Object.entries(files)) map.set(norm(path), text);
  const readFile = (path) => {
    const key = norm(path);
    if (!map.has(key)) throw Object.assign(new Error(`ENOENT: ${path}`), { code: 'ENOENT' });
    return map.get(key);
  };
  const exists = (path) => map.has(norm(path));
  const calls = [];
  const runImpl = run ?? (() => ({ code: 0, stdout: '', stderr: '' }));
  const recordingRun = (...args) => { calls.push(args); return runImpl(...args); };
  return { ctx: { home: HOME, cwd, readFile, exists, run: recordingRun, now }, calls };
}

// camelCase preToolUse payload from the hooks reference: { sessionId, timestamp, cwd, toolName, toolArgs }
export function preToolUse(toolName, toolArgs, cwd = `${REPO}\\src`) {
  return { sessionId: 's1', timestamp: 1767323045000, cwd, toolName, toolArgs };
}

// camelCase subagentStop payload from the hooks reference
export function subagentStop(response, { agentId = 'agent-1', cwd = `${REPO}\\src` } = {}) {
  return {
    sessionId: 's1', timestamp: 1767323045000, cwd, transcriptPath: 'C:\\tmp\\t.jsonl',
    agentId, agentType: 'custom', agentName: 'implementer', response, stopReason: 'end_turn',
  };
}

export function isDeny(result) {
  return result?.permissionDecision === 'deny' && typeof result.permissionDecisionReason === 'string' && result.permissionDecisionReason.length > 0;
}
