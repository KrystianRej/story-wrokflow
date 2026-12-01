# story-workflow

A GitHub Copilot plugin that takes a work item from Azure Boards to merged pull requests. You type `/story <work-item-id>` and it works through five steps. Requirement rows drive every step: the acceptance criteria are rows, each test names the row it proves, and each repo's trace check keeps the two in step. It is written for a team whose product is a server-driven UI platform: a Lit component library that renders generated forms, an Angular host app that embeds it, and a NestJS BFF in front of an upstream service.

Nothing in the plugin names our product, services or hosts, and none of it is committed into the product repos. Every developer installs it once, and it learns from every run (see [CONTRIBUTING.md](CONTRIBUTING.md)).

## The command

| Typed | What it does |
| --- | --- |
| `/story <work-item-id>` | Starts work on that work item, or carries on if it was started before, on any PC. |
| `/story` | Lists the work items with work in progress on this PC and continues the one you name. |
| `/story <work-item-id> hotfix` | For production broken now: Build, Prove and Ship first, Requirements right after. |

## The five steps

A step ends only where something outside the work has to say yes: a person's approval, a green run or a merge.

| Step | What happens | Ends when |
| --- | --- | --- |
| 1. Understand | Reads the work item and its parent, finds the repos and paths the work touches, drafts or checks each repo profile, and says which later parts apply. | You confirm or overrule in one line. |
| 2. Requirements | Drafts the acceptance criteria as rows (user story) or finds the row a bug breaks, plus an ADR or design doc when one is worth it. | The product owner's approval is recorded, and the tech lead's when there is a design doc. |
| 3. Build | Copies the approved criteria in with real IDs, writes failing tests first from the rows and records each red run, then the code. | Tests pass and each repo's trace check is green. |
| 4. Prove | Runs the test layers the change touches, one review of the diff against the rows when rows changed or a risky path was touched, one fix round. | Everything is green and the fixes are in. |
| 5. Ship | Checks the rows still match the approved criteria, opens the PRs, updates the work item comment, ends with `Lessons:` lines. | The PRs are merged. |

## Where things live

| What | Where |
| --- | --- |
| The workflow: skills, agents, command, hooks, scripts | This plugin, installed from the team's private marketplace |
| A work item's working files (`state.md`, `ledger.md`, `plan.md` and others) | `~/.story-workflow/work/<work-item-id>/` on your PC, or a folder you pick |
| The shared state of a work item | One "Workflow state" comment on the work item |
| Repo profiles (commands, paths, prefixes, test layers, the repo's own skills) | The docs repo, `workflow/profiles/<repo>.md` |
| ADRs, design docs, feature docs | The docs repo, through one PR per story |
| Requirement rows, tests, trace check | Each product repo |
| Plugin settings: docs repo path, working folder | `~/.story-workflow/config.json`, written on first run |

## Install

See [docs/install.md](docs/install.md). Before relying on the hooks on a work PC, run the checks in [docs/day-one-tests.md](docs/day-one-tests.md). A worked example, one bug and one story in an invented room booking domain, is in [docs/examples/room-booking.md](docs/examples/room-booking.md). To move the repo into your organisation and adapt it, see [docs/migrating.md](docs/migrating.md).

## Repo layout

[docs/CONTRACTS.md](docs/CONTRACTS.md) holds the names, file formats and module exports every part agrees on. The plugin itself is in `plugins/story-workflow/`.
