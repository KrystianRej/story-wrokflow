# Functional requirements: the plugin's scripts

These rows cover the parts of the plugin whose behaviour a test can prove: the shared modules, the step checks, the
lock check, the row check, the four hooks, the story-tools MCP server and the two repo tools. Skills and agents are
prose and are proved by review. Shapes and formats are in [../CONTRACTS.md](../CONTRACTS.md); a row cites the section.
Proof `unit` means a `node:test` test beside the module.

## Config and active work item

| ID | Requirement | Source | Proof |
| --- | --- | --- | --- |
| SW-FR-CFG-1 | When `config.json` is missing or has no `workRoot`, `readConfig` shall return `workRoot` as `<home>/.story-workflow/work`. | CONTRACTS 4 | unit |
| SW-FR-CFG-2 | When `active.json` is missing or is not valid JSON, `readActive` shall return `null`. | CONTRACTS 4 | unit |
| SW-FR-CFG-3 | `isInsideActiveRepo` shall return true only when `cwd` equals or is below one of `active.repos`, comparing without case on Windows and treating `\` and `/` as the same. | CONTRACTS 4 | unit |

## State and ledger

| ID | Requirement | Source | Proof |
| --- | --- | --- | --- |
| SW-FR-STATE-1 | `parseState` shall read every `key: value` pair, including several on one line separated by ` · `, and `formatState` of its result shall parse back to the same pairs. | CONTRACTS 5 | unit |
| SW-FR-STATE-2 | If a `state_write` call would drop a part that `parts:` already lists, then the server shall refuse the write and leave `state.md` unchanged. | CONTRACTS 5, 10 | unit |
| SW-FR-LEDGER-1 | `parseLedger` shall return each `red`, `green`, `unlocks`, `approval`, `rule-row`, `ruling` and `lesson` line as an entry with the fields CONTRACTS section 5 names, and ignore every other line. | CONTRACTS 5 | unit |
| SW-FR-LEDGER-2 | If a line handed to `validateLine` starts with a known kind but has a different number of ` · ` fields than its format, then `validateLine` shall return a message naming the kind and the expected fields. | CONTRACTS 5 | unit |

## Repo profile

| ID | Requirement | Source | Proof |
| --- | --- | --- | --- |
| SW-FR-PROF-1 | `parseProfile` shall read the six sections of CONTRACTS section 6 by their column headers, and return an empty value for a section that is missing. | CONTRACTS 6 | unit |
| SW-FR-PROF-2 | `staleEntries` shall list each path or glob in Requirements `index`, `row-files`, `test-globs`, Flagged paths, Repo skills by step and PRs `pr-template` that matches no file in the repo. | CONTRACTS 6, 7 | unit |

## Step checks and the test lock

| ID | Requirement | Source | Proof |
| --- | --- | --- | --- |
| SW-FR-STEP-1 | If `step` is `understand` and `repos:` is empty or `parts:` is missing, then `checkStep` shall return `ok: false` with a problem naming the missing key. | CONTRACTS 8 | unit |
| SW-FR-STEP-2 | If `step` is `requirements`, `parts` lists `acceptance-criteria` and the ledger has no `approval: acceptance-criteria`, then `checkStep` shall refuse; the same holds for `design-doc`. | CONTRACTS 8 | unit |
| SW-FR-STEP-3 | If `step` is `build` and a `rule-row` has no `red` for the same row and repo, then `checkStep` shall refuse and name the row. | CONTRACTS 8 | unit |
| SW-FR-STEP-4 | If `step` is `build` or `ship` and a row in `approved-ac.md` has an `AC-n` ID, or its text differs from the capability row with the same ID, then `checkStep` shall refuse and name the row. | CONTRACTS 8 | unit |
| SW-FR-STEP-5 | If `step` is `prove` and a `red` has no `green` for the same row and repo, then `checkStep` shall refuse and name the row. | CONTRACTS 8 | unit |
| SW-FR-STEP-6 | `checkStep` shall apply the approval refusals only when `step` is `requirements`, so a hotfix ships before its catch-up, and shall refuse a step name outside understand, requirements, build, prove, ship. |
| SW-FR-STEP-7 | If `step` is `understand` and `repos:` or `parts:` still holds a template placeholder (a value with `<`), then `checkStep` shall refuse and name the key. | CONTRACTS 8 | unit |
| SW-FR-LOCK-1 | `lockViolations` shall report a red-recorded test file whose assertion lines at the red's commit differ from its assertion lines now, with the lines removed and added. | CONTRACTS 7 | unit |
| SW-FR-LOCK-2 | Where an `unlocks:` entry names the test file and repo, `lockViolations` shall not report that file. | CONTRACTS 7 | unit |
| SW-FR-LOCK-3 | `assertionLines` shall return each whole assertion statement, from a line that contains one of the assertion markers CONTRACTS section 7 lists to the line where its brackets balance, trimmed and joined, so a change to an expected value on a wrapped line is a violation and a change to any other line is not. |
| SW-FR-LOCK-4 | Where a test file has several `red:` entries, `lockViolations` shall count an assertion as removed against the earliest red's commit and as added against the latest red's commit. | CONTRACTS 7 | unit |

## Row check

| ID | Requirement | Source | Proof |
| --- | --- | --- | --- |
| SW-FR-ROW-1 | `checkRows` shall report a row of a `| ID | Requirement | Source | Proof |` table that does not have exactly four cells. | requirements-agents brief, check 1 | unit |
| SW-FR-ROW-2 | `checkRows` shall report an ID that is none of `<TYPE>-<PREFIX>-<n>` (TYPE one of FR, FM, I, NFR, C), `C-<n>`, `NFR-<FAMILY>-<n>` or `NFR-<FAMILY>-<PREFIX>-<n>` (FAMILY an upper-case word), with PREFIX one of the given prefixes, and an ID that appears twice. | check 2 | unit |
| SW-FR-ROW-3 | `checkRows` shall report a requirement without exactly one "shall". | check 3 | unit |
| SW-FR-ROW-4 | `checkRows` shall report an FM row that does not start with "If", a row starting with "If" that has no "then", and a C row that does not start with "External." or "Limitation.". | check 4 | unit |
| SW-FR-ROW-5 | Where `capability` is true, `checkRows` shall report a row that contains a backtick, a camelCase, dotted or slash token (a dot counts only between two letters, so a version or a decimal passes), or one of the vague words fast, quick, user-friendly, correctly, as expected, appropriate. | check 6 | unit |
| SW-FR-ROW-6 | `checkRows` shall report, as a warning, a row longer than `rowLength` when one is given, and a line with an em or en dash. | check 12 | unit |
| SW-FR-ROW-7 | `checkRows` shall report, as a warning, a row containing any security phrase of the requirements-agents brief's check 14. | check 14 | unit |

## Hooks

| ID | Requirement | Source | Proof |
| --- | --- | --- | --- |
| SW-FR-HOOK-1 | If `active.json` is missing or the call's working folder is outside its repos, then every hook shall return `{}`. | CONTRACTS 9 | unit |
| SW-FR-HOOK-2 | If a hook throws or its input is not valid JSON, then the hook shall write `{}` to stdout and the error to stderr. | CONTRACTS 9 | unit |
| SW-FR-HOOK-3 | When a read, search or shell call names a path matching `.env`, `.env.*`, `env_example` or a folder named `environments`, `no-env-reads` shall deny it with a reason that says to search a repo folder instead; a shell call that only stages, commits or moves such a path is allowed. | CONTRACTS 9 | unit |
| SW-FR-HOOK-4 | When a shell call runs `git push` and the profile's `trace-required` command exits non-zero, `no-push-while-red` shall deny it with the command's last lines in the reason; a command that runs out of time counts as no answer and gives `{}`. | CONTRACTS 9 | unit |
| SW-FR-HOOK-5 | Where the repo has no profile or the profile has no `trace-required` command, `no-push-while-red` shall return `{}`. | CONTRACTS 9 | unit |
| SW-FR-HOOK-6 | When a subagent stops with no line starting with `Lessons:` in its last message, `require-lessons` shall block the stop once, and shall let the same subagent's next stop pass. | CONTRACTS 9 | unit |
| SW-FR-HOOK-7 | When an edit or write to a file matching the profile's `test-globs` adds a line with one of the smells CONTRACTS section 9 lists, `test-smells` shall deny it and name the smell and the line. | CONTRACTS 9 | unit |
| SW-FR-HOOK-8 | Where an added line ends with `// smell-ok: <reason>`, `test-smells` shall let that line pass. | CONTRACTS 9 | unit |

## The story-tools server

| ID | Requirement | Source | Proof |
| --- | --- | --- | --- |
| SW-FR-MCP-1 | When the server receives `initialize`, it shall answer with its name, version and the `tools` capability. | MCP spec | unit |
| SW-FR-MCP-2 | When the server receives `tools/list`, it shall list every tool of CONTRACTS section 10 with an input schema. | CONTRACTS 10 | unit |
| SW-FR-MCP-3 | If `tools/call` names an unknown tool or fails its input schema, then the server shall answer with an error result naming the problem, and keep running. | MCP spec | unit |
| SW-FR-MCP-4 | When `work_start` runs, the server shall create `<workRoot>/<workItem>/` from the templates without overwriting a file that exists, and write `active.json`. | CONTRACTS 10 | unit |
| SW-FR-MCP-5 | When `ledger_append` gets a line that `validateLine` rejects, the server shall not append it and shall return the message. | CONTRACTS 10 | unit |
| SW-FR-MCP-6 | When a tool of CONTRACTS section 10 without its own row is called with valid input, the server shall return the output that section's table names for it. | CONTRACTS 10 | unit |
| SW-FR-MCP-7 | If a tool's `repoPath` is not one of the active work item's repos, or a `file` input resolves outside `repoPath`, then the server shall refuse the call; the profile a tool reads is always `<docsRepoPath>/workflow/profiles/<repo folder name>.md`, never a path from the caller. | security review | unit |
| SW-FR-MCP-8 | When `work_start` runs, the server shall fill `work-item` and `repos` in the new `state.md` from its inputs, and on a later call for the same work item shall rewrite `active.json` with the union of the repos given and the repos in `state.md`. | final review | unit |
| SW-FR-LOCK-5 | If a ledger `red:` entry's commit is not 4 to 64 hex characters, or its test file starts with `-` or contains `..`, then `lockViolations` shall report it as unreadable and never pass it to git. | security review | unit |

## Shipped files

| ID | Requirement | Source | Proof |
| --- | --- | --- | --- |
| SW-FR-SHIP-1 | `plugin.json`, `mcp.json` and `hooks.json` shall carry the fields the saved Agent Plugins and hook references require: both `$schema` values, a `type` on every MCP server, a `command` or `bash`/`powershell` on every hook entry. | agent-plugins-spec 7.2 | unit |
| SW-FR-SHIP-2 | The shipped `templates/state.md` and `templates/ledger.md`, parsed by `parseState` and `parseLedger`, shall give no placeholder value and no ledger entry, and `work_start` followed by the Understand writes (`state_write` of `repos` and `parts`) shall pass `step_check understand`. | final review | unit |

## Repo tools

| ID | Requirement | Source | Proof |
| --- | --- | --- | --- |
| SW-FR-NAMES-1 | `findBanned` shall report each line that contains a banned word or phrase, without case, matching single words as whole words only. | CONTRACTS 7 | unit |
| SW-FR-NAMES-2 | If no banned-words list is found (no file and no `BANNED_WORDS` variable), then `check-names.mjs` shall exit with code 2 and say where the list goes. | CONTRACTS 4 | unit |
| SW-FR-LINKS-1 | `brokenLinks` shall report each relative Markdown link whose target file does not exist, and `check-links.mjs` shall exit 1 when any is found. | final review | unit |
| SW-FR-UP-1 | `parseSources` shall read every `source: <owner>/<repo>@<sha> <path>` line of a skill file. | CONTRACTS 3, 7 | unit |
| SW-FR-UP-2 | `changedSince` shall mark a source file changed when the comparison between its recorded commit and the upstream default branch lists that path. | CONTRACTS 7 | unit |
