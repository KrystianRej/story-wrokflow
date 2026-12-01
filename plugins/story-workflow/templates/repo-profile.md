# Workflow profile: <repo>

Saved in the docs repo at `workflow/profiles/<repo>.md`. The plugin reads the tables under these headings, so keep the
headings and the column names. Paths are globs from the repo root in backticks; several are separated by commas. Draft
it from `package.json`, `nx.json`, `project.json` files, folders, `.github/skills`, the PR template and `.husky/`; the
developer confirms it in a docs repo PR.

## Commands

Commands run in `cmd.exe` on Windows and in `sh` elsewhere, so write each one as a plain call that works in both
(`npm run x`, `npx nx run y`): no `&&` chains with shell variables, no quoting that differs between shells. The
`trace-required` command must finish in under 4 seconds, because the push gate gives it that long.

| Name | Command |
| --- | --- |
| `install` | `npm ci` |
| `build` | `npm run build` |
| `lint` | `npm run lint` |
| `typecheck` | `npm run typecheck` |
| `test-unit` | `npm run test` |
| `test-component` | `<command, or empty>` |
| `test-route` | `<command, or empty>` |
| `test-database` | `<command, or empty>` |
| `test-platform` | `<command, or empty>` |
| `trace-report` | `<the trace check in report mode>` |
| `trace-required` | `<the trace check in required mode>` |

## Requirements

| Key | Value |
| --- | --- |
| `index` | `docs/requirements/index.md` |
| `row-files` | `docs/requirements/*.md` |
| `prefixes` | `FR-BOOK, NFR-BOOK` |
| `proof-layers` | `unit, route, database, platform` |
| `test-globs` | `src/**/*.spec.ts` |
| `test-title-rule` | the row ID starts the test title: `FR-BOOK-12 rejects an overlapping booking` |
| `row-length` | `300` |
| `bug-ticket-format` | `Known bug: <ticket id>` |
| `repo-rules` | <rules that hold for this repo only> |
| `capability-repo` | `this repo` |
| `capability-index` | `docs/capabilities/index.md` |
| `capability-files` | `docs/capabilities/*.md` |
| `glossary` | `docs/glossary.md` |
| `decisions` | `docs/decisions/` |

## Flagged paths

| Paths | Flag |
| --- | --- |
| `openapi/**` | `contract` |
| `src/migrations/**` | `migration` |
| `src/layouts/**` | `layouts` |
| `src/components/*/index.ts` | `public-api` |
| `src/i18n/**` | `translations` |

## Repo skills by step

| Skill or agent | Step | Paths | When |
| --- | --- | --- | --- |
| `<repo-skill>` | build | `src/**` | writing or changing production code |
| `<repo-test-skill>` | build | `src/**/*.spec.ts` | writing tests |

## PRs and commits

| Key | Value |
| --- | --- |
| `pr-template` | `.github/pull_request_template.md` |
| `pr-title-rule` | `<type>(<scope>): <summary>` |
| `commit-hook-writes-ab` | `no` |

## Lessons for this repo

| Lesson | Rule |
| --- | --- |
| <a trap that holds only in this repo> | <the rule that avoids it> |
