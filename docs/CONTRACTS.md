# Contracts

The shapes every part of the plugin agrees on: where files live, what each skill and agent is called, the formats of
the working files and the repo profile, and the Node modules with their exported functions. A part that needs a shape
not written here adds it here in the same change.

## 1. Repository layout

```
.github/plugin/marketplace.json         the marketplace index (Copilot reads this path)
.github/workflows/check.yml             node tests, link check (the name check runs locally)
.github/ISSUE_TEMPLATE/lesson.md        the lesson issue template
.gitattributes                          LF everywhere
README.md  CONTRIBUTING.md  CHANGELOG.md  THIRD-PARTY-NOTICES.md  CODEOWNERS
docs/CONTRACTS.md                       this file
docs/requirements/                      rows for the parts with testable behaviour (SW- prefix)
docs/examples/                          the worked example, in an invented domain (room booking)
tools/check-names.mjs                   banned-words check over the repo
tools/upstream-check.mjs                lists upstream changes to adapted skills
tools/*.test.mjs
plugins/story-workflow/
  plugin.json                           Agent Plugins 1.0 manifest
  mcp.json                              the story-tools server
  mcp/server.mjs                        MCP over stdio, no dependencies
  mcp/*.test.mjs
  scripts/lib/*.mjs                     shared modules (section 7)
  scripts/hooks/*.mjs                   the four hooks
  scripts/*.mjs                         CLIs: check-step, lock-check, row-check
  scripts/**/*.test.mjs
  skills/<name>/SKILL.md (+ references/)
  com.github.copilot/
    commands/story.md
    agents/<name>.agent.md
    rules/*.md
    hooks/hooks.json
  templates/                            working-file and story templates
```

No npm dependencies anywhere: Node 20 or later, ESM (`.mjs`), `node:test` and `node:assert/strict`.

## 2. Names

### Skills (`plugins/story-workflow/skills/`)

| Skill | One line | Written by |
| --- | --- | --- |
| `story` | the orchestrator: one `/story` command, five steps, resume, profile drafting, lessons | 1A |
| `listing-behaviour` | read code into a behaviour list with evidence and a mark per line | 1B |
| `writing-requirements` | sort a finding and write an EARS row with type, ID, Source and Proof | 1B |
| `finding-requirements` | find rows by topic or ID and write an uncommitted view | 1B |
| `reviewing-requirements` | check rows for testability, level, language, duplicates, and against the code | 1B |
| `writing-tests` | how to write and judge tests in any stack | 1C |
| `test-first` | the test seat, recorded reds, locked tests, refactor on green | 1C |
| `test-layers` | the five layers across the three repos and which proves which row | 1C |
| `writing-plainly` | plain prose for every text a person reads | 1C |
| `orchestrating-subagents` | briefs, parallel parts, file ownership, reports with `Lessons:` | 1C |
| `maintaining-dependencies` | dependency and security-alert upkeep, one copy for all repos | 1C |
| `settling-decisions` | interview the developer round by round until no decision is open | 1D |
| `domain-docs` | glossary, ADRs and design docs in the docs repo | 1D |
| `designing-modules` | deep modules and seams for a big story's design doc | 1D |
| `diagnosing-defects` | reproduce, minimise, find the cause, regression test first | 1D |
| `writing-skills-and-agents` | how to write a skill or an agent file for this plugin | 1D |

Skill names: lowercase, hyphens, at most 64 characters, never the same as a skill in the three product repos or in a
public collection we copied from.

### Agents (`plugins/story-workflow/com.github.copilot/agents/`)

| Agent | Role | Written by |
| --- | --- | --- |
| `requirements-lead` | runs the requirements jobs and hands work to the five below | 1B |
| `behaviour-lister` | lists behaviour from code with evidence | 1B |
| `row-writer` | writes rows from a behaviour list or a story | 1B |
| `row-reviewer` | reviews rows; never sees the writer's report | 1B |
| `row-fixer` | fixes rows from review findings | 1B |
| `cross-checker` | compares capability files with each other and with technical rows | 1B |
| `test-writer` | the test seat: writes tests first from rows, records reds | 1C |
| `implementer` | writes the code that makes locked tests pass | 1C |
| `reviewer` | one review seat over a diff against the rows | 1C |
| `test-runner` | runs suites, sorts each failure (product, test, environment, flaky) | 1C |
| `researcher` | answers one question from primary sources into one findings file | 1C |

Agent files: frontmatter `name` (as above), `description` in single quotes, 50 to 150 characters, `tools` with the least
it needs (aliases: `read`, `edit`, `search`, `execute`, `web`, `agent`, `todo`), `user-invocable: false` for every agent
except `requirements-lead`. No `model` field (proposal section 6). Body order: who it is, Before you start, Workflow, Rules,
Report. Every report ends with a `Lessons:` line.

## 3. Writing rules for every Markdown part

- The reader is a Copilot agent on Claude Sonnet, on Windows, in PowerShell, without `rg`. Commands are PowerShell or
  `node`, `git`, `gh`. Searches use the editor's search tool or `git grep`.
- A `SKILL.md` has frontmatter `name` and `description` (single quotes, 10 to 1024 characters, what it does and when,
  no steps). Body: about 200 lines at most; longer material goes to `references/`. Every step ends in a result an
  agent can check.
- One source of truth: a rule lives in one file; others link to it.
- No product, service, host or company names, no decision IDs, no story IDs. Use: the component library, the host
  app, the BFF, the upstream service, the upstream stub, the docs repo, the tracker (Azure Boards), the work item.
- Plain prose: no em dashes, no bold labels on every bullet, no "not X but Y", no closing one-liners.
- Skills adapted from `mattpocock/skills` carry, under the frontmatter, the line
  `source: mattpocock/skills@d1478fcb140db0b93c0c8df17bcfd311844749d0 <path of the source file>` (one per source file)
  and a line `Adapted from Matt Pocock's skills, MIT licence (see [THIRD-PARTY-NOTICES.md](<relative path>)).`, the
  link resolving to `plugins/story-workflow/THIRD-PARTY-NOTICES.md` from the file that holds it (the repo root keeps
  the same text).

## 4. The developer's machine

`~/.story-workflow/` (on Windows `%USERPROFILE%\.story-workflow\`):

| Path | What |
| --- | --- |
| `config.json` | `{ "docsRepoPath": "<abs path>", "workRoot": "<abs path>" }`; `workRoot` defaults to `~/.story-workflow/work` |
| `active.json` | written by `/story` when it starts or resumes, removed when the work item ships: `{ "workItem": "1234", "repos": ["<abs repo root>", ...], "since": "<ISO time>" }` |
| `banned-words.txt` | one word or phrase per line, for `tools/check-names.mjs`; never committed |
| `work/<work-item-id>/` | the working folder (section 5) |

The hooks act only when `active.json` exists and the tool call's working folder is inside one of its `repos`.

## 5. The working folder: `work/<work-item-id>/`

### `state.md`

One `key: value` pair per line (a line may hold several, separated by ` · `). Keys:

```
work-item: 1234 · parent: 1200 · type: User Story
step: understand            one of understand, requirements, build, prove, ship, done
hotfix: no                  yes only for `/story <id> hotfix`
repos: <name>=<abs path>, <name>=<abs path>
branches: <name>=<branch>, <name>=<branch>
parts: acceptance-criteria, design-doc, adr, rows, plan, platform-tests, review
skipped: <part>=<why>, <part>=<why>
approved-ac: approved-ac.md          present once the PO approved; the frozen text
docs-pr: <url or none>
```

`parts:` lists what the step plan includes; parts can be added, never removed.

### `ledger.md`

One entry per line, each starting with its kind. The scripts read only these kinds; other lines are free notes.

```
red: <row-id> · <test file, repo-relative> · <test title> · <commit> · <ISO date> · <repo name>
green: <row-id> · <test file> · <commit> · <ISO date> · <repo name>
unlocks: <test file> · <repo name> · <reason>
approval: <acceptance-criteria|design-doc> · <who> · <link> · <ISO date>
rule-row: <row-id> · <repo name>                 a row with a rule or a computed value; needs a red before Build ends
ruling: <what> · <why> · <cost if wrong>
lesson: <what happened> · <rule> · <where the rule belongs>
```

### Other files

`now.md` (where it stands, next step, open questions), `plan.md` (parts, owners, order), `changes.md` (one row per
behaviour change: before, after, who asked, basis), `questions.md` (open questions with a recommendation each, and who
answers), `approved-ac.md` (the acceptance criteria exactly as approved, one row per line in the capability file's
table format), `draft-ac.md` (the `AC-n` rows before approval). Agents may add their own working files: `behaviour-list-<topic>.md`, `view-<topic>.md`, `review-<topic>.md`, `cross-check-<date>.md`. Templates live in `plugins/story-workflow/templates/`.

Who writes the ledger lines: the `test-writer` agent commits its tests and stubs first, then records each `red:` with that commit; the story skill commits the implementer's files, then the `test-runner` agent records `green:` from a run on that clean tree; the story skill records `approval:`, `rule-row:` and `unlocks:` lines from the developer's word; any agent records `ruling:` and `lesson:` lines. `row_check` reports an `AC-n` ID as malformed; agents ignore that finding on `draft-ac.md` only.

## 6. The repo profile (in the docs repo: `workflow/profiles/<repo>.md`)

A Markdown file with these `##` sections, each a table with exactly these column headers, so `parseProfile` can read it:

| Section | Columns |
| --- | --- |
| `## Commands` | `Name`, `Command`. Names used by the plugin: `install`, `build`, `lint`, `typecheck`, `test-unit`, `test-component`, `test-route`, `test-database`, `test-platform`, `trace-report`, `trace-required` |
| `## Requirements` | `Key`, `Value`. Keys: `index`, `row-files`, `prefixes`, `proof-layers`, `test-globs`, `test-title-rule`, `row-length`, `bug-ticket-format`, `repo-rules`, `capability-repo` (the name of the repo that holds the capability files, or `this repo`), `capability-index` (the capability index path in that repo), `capability-files` (glob of capability files in that repo), `glossary` (the glossary path, in this repo or the capability repo), `decisions` (the folder that holds ADRs) |
| `## Flagged paths` | `Paths`, `Flag`. Flags: `contract`, `migration`, `layouts`, `public-api`, `translations` |
| `## Repo skills by step` | `Skill or agent`, `Step`, `Paths`, `When` |
| `## PRs and commits` | `Key`, `Value`. Keys: `pr-template`, `pr-title-rule`, `commit-hook-writes-ab` (`yes` or `no`) |
| `## Lessons for this repo` | `Lesson`, `Rule` |

Paths are globs from the repo root in backticks; several are separated by commas.

## 7. Node modules

All under `plugins/story-workflow/scripts/` unless named otherwise. Every function is pure or takes its file system and
process calls as arguments (`{ readFile, exists, run }`), so tests need no real repo. CLIs are thin wrappers.

| Module | Exports |
| --- | --- |
| `lib/config.mjs` | `readConfig({ home, readFile })` → `{ docsRepoPath, workRoot }`; `readActive({ home, readFile })` → the parsed `active.json` or `null`; `isInsideActiveRepo(active, cwd)` → boolean (case-insensitive on Windows, `\` and `/` equal) |
| `lib/state.mjs` | `parseState(text)` → `{ [key]: string }`; `formatState(obj)` → text, keys in the order of section 5 |
| `lib/ledger.mjs` | `parseLedger(text)` → `{ red: [], green: [], unlocks: [], approval: [], ruleRow: [], ruling: [], lesson: [] }`, each entry an object with the fields of section 5; `formatEntry(kind, fields)` → one line; `validateLine(line)` → `null` or a message |
| `lib/profile.mjs` | `parseProfile(markdown)` → `{ commands, requirements, flaggedPaths, repoSkills, prs, lessons }`; `staleEntries(profile, { repoRoot, exists, glob })` → `[{ section, value, why }]` for each path or glob that matches nothing |
| `lib/assertions.mjs` | `assertionLines(source)` → the trimmed lines that assert (`expect(`, `assert.`, `assert(`, `.should`, `toBe`, `toEqual`, `toMatch`, `toThrow`, `toHaveBeenCalled`) |
| `lock-check.mjs` | `lockViolations({ ledger, readAtCommit, readNow })` → `[{ testFile, repo, removed: [], added: [] }]` for each red-recorded test whose assertion lines differ between the red's commit and now, unless an `unlocks:` entry names that file and repo |
| `check-step.mjs` | `checkStep({ step, state, ledger, approvedAc, capabilityRows, lockViolations })` → `{ ok, problems: [] }` (section 8) |
| `row-check.mjs` | `checkRows(markdown, { prefixes, rowLength, capability })` → `[{ line, id, check, message }]` (the checks listed in `docs/requirements/functional.md`, SW-FR-ROW rows) |
| `hooks/no-env-reads.mjs` | `decide(input, ctx)` → `{}` or a deny object (section 9) |
| `hooks/no-push-while-red.mjs` | `decide(input, ctx)` |
| `hooks/require-lessons.mjs` | `decide(input, ctx)` |
| `hooks/test-smells.mjs` | `decide(input, ctx)` |
| `tools/check-names.mjs` (repo root) | `findBanned(files, words)` → `[{ file, line, word }]`, case-insensitive, whole words for single words |
| `tools/upstream-check.mjs` (repo root) | `parseSources(skillText)` → `[{ repo, sha, path }]`; `changedSince({ sources, compare })` → `[{ path, sha, changed }]` |
| `mcp/server.mjs` | `handle(message, tools)` → the JSON-RPC response or `null` for a notification; `createTools(deps)` → the tool table (section 10) |

`ctx` for hooks: `{ home, cwd, readFile, exists, run, now }`.

## 8. Step exit checks

| Step | Refused when |
| --- | --- |
| `understand` | `repos:` empty, or `parts:` missing |
| `requirements` | `parts` has `acceptance-criteria` and no `approval: acceptance-criteria`; `parts` has `design-doc` and no `approval: design-doc` |
| `build` | a `rule-row:` with no `red:` for that row and repo; `lockViolations` non-empty; a row of `approved-ac.md` whose text differs from the capability file's row with the same ID, or whose ID is still `AC-n` |
| `prove` | a `red:` with no `green:` for the same row and repo |
| `ship` | the `approved-ac.md` comparison of `build` |

`hotfix: yes` runs the steps in the order understand, build, prove, ship, requirements: the fix ships first and the
catch-up follows. The approval refusals apply only at the `requirements` check, for a hotfix as for any work item;
`build`, `prove` and `ship` never apply them. Any other step name is refused. A value still holding a template
placeholder (`<`) counts as missing.

## 9. Hooks

Copilot hook events, payloads and outputs: `https://docs.github.com/en/copilot/reference/hooks-reference`. Each hook
script reads the event JSON on stdin and writes one JSON object on stdout. Every hook:
- returns `{}` when `active.json` is missing or the working folder is outside its repos;
- returns `{}` on any internal error, and writes the error to stderr;
- finishes within 5 seconds; a child command that runs out of time is killed with its process tree and counts as no
  answer (`{}`), so a profile's `trace-required` command must finish in under 4 seconds to gate a push.

| Hook | Event | Denies when |
| --- | --- | --- |
| `no-env-reads` | `preToolUse` | a read, search or shell call names a path matching `.env`, `.env.*`, `env_example`, or a folder called `environments` (any depth), git commands included; the developer stages, commits or moves such a path by hand |
| `no-push-while-red` | `preToolUse` | a shell call runs `git push` and the repo's `trace-required` command (from the profile) exits non-zero; no profile or no command: `{}` |
| `require-lessons` | `subagentStop` | the subagent's last message has no line starting with `Lessons:`; blocks once per subagent (a second stop passes) |
| `test-smells` | `preToolUse` | an edit or write to a file matching the profile's `test-globs` adds `.only(`, `fit(`, `fdescribe(`, a `.skip(` or `xit(` without a reason, `waitForTimeout(` or `sleep(`, `{ force: true }`, `retries(`, `expect.assertions(0)`, or a `jest.mock`/`vi.mock` of the file under test; a line ending in `// smell-ok: <reason>` passes |

Deny output: `{ "permissionDecision": "deny", "permissionDecisionReason": "<what and how to fix>" }`. The `subagentStop`
block output follows the reference's block format.

## 10. The story-tools MCP server

`mcp.json`:

```json
{ "$schema": "https://agent-plugins.org/schemas/1.0.0/mcp.schema.json", "mcpServers": { "story-tools": { "type": "stdio", "command": "node", "args": ["${PLUGIN_ROOT}/mcp/server.mjs"] } } }
```

Every tool that touches a repo takes `repoPath` (absolute), because a plugin MCP server is not told the workspace
folder. Tools:

| Tool | Input | Output |
| --- | --- | --- |
| `config_read` | none | the config and the active work item |
| `work_start` | `workItem`, `repos[]` | creates the working folder from templates, writes `active.json` |
| `work_finish` | `workItem` | removes `active.json` if it names this work item |
| `state_read` | `workItem` | `state.md` parsed, plus the ledger parsed |
| `state_write` | `workItem`, `changes` (key → value) | merged and written `state.md`; refuses to remove a part from `parts:` |
| `ledger_append` | `workItem`, `line` | appends a line after `validateLine` |
| `step_check` | `workItem`, `step` | `checkStep`'s result, with `lockViolations` read through `git show` |
| `profile_check` | `repoPath`, `profilePath` | `staleEntries` |
| `run_repo_command` | `repoPath`, `profilePath`, `name` | runs the named profile command with `cwd: repoPath`; exit code, last 200 lines |
| `row_check` | `repoPath`, `profilePath`, `file` | `checkRows` on that file with the profile's prefixes and row length |
| `plugins_list` | none | the folders under `~/.copilot/installed-plugins/` |
