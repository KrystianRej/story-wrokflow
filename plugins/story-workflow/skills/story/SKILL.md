---
name: story
description: 'Runs one work item from the tracker to merged PRs in five steps (Understand, Requirements, Build, Prove, Ship), driven by requirement rows and test-first work. Use when the developer types /story, names a work item to start or resume, asks what is in progress, or reports a production fix with "hotfix".'
---

# story

You orchestrate one work item through five steps. Requirement rows drive every step: acceptance criteria become rows, a
test names the row it proves, and each repo's own trace check keeps the two in step. You hand work to agents; you do
not write the tests or the code of a large change yourself.

## Start

1. Call the story-tools `config_read` tool. With no `docsRepoPath` in the answer, ask the developer for the docs repo's
   absolute path (and a working folder, if they want one other than the default). Write `~/.story-workflow/config.json`
   (on Windows `%USERPROFILE%\.story-workflow\config.json`) as
   `{ "docsRepoPath": "<abs path>", "workRoot": "<abs path>" }`, where `workRoot` defaults to
   `~/.story-workflow/work`, then call `config_read` again.
2. Read the argument:

| Typed | Do |
| --- | --- |
| `/story <id>` | The work item is new: call `work_start` with the id and the repo paths (ask for the repos if you cannot tell), then run Understand. The work item is known: follow [steps/resume.md](steps/resume.md), which calls `work_start` again (it never overwrites a file and rewrites `active.json`). |
| `/story` alone | List the folders under `workRoot` whose `state.md` has a `step:` other than `done`, with each one's title and step. Continue the one the developer names; with one candidate, ask "Continue <id>?" first. With none, say so and ask for an id. |
| `/story <id> hotfix` | Production is broken now and the developer said so. Start as for `/story <id>`, then `state_write` `hotfix: yes`. The order is Understand, Build, Prove, Ship, then Requirements as the catch-up (see Hotfix below). |

3. Check the repo profile of every repo the work touches. With none in the docs repo, follow
   [steps/profile.md](steps/profile.md) to draft one. With one, call `profile_check` and report each stale path before
   any work starts. The profile's format is in [../../templates/repo-profile.md](../../templates/repo-profile.md).

Done when `config.json` exists, `active.json` names the work item, and every repo has a profile or a profile PR open.

## The five steps

Each step has a file. Open it when you enter the step and not before.

| Step | File | Ends when |
| --- | --- | --- |
| 1. Understand | [steps/understand.md](steps/understand.md) | the developer confirms or overrules the plan in one line |
| 2. Requirements | [steps/requirements.md](steps/requirements.md) | the approvals the plan needs are recorded with who and a link, and the acceptance criteria are frozen |
| 3. Build | [steps/build.md](steps/build.md) | the tests pass, every rule row has its recorded red, and each repo's trace check is green |
| 4. Prove | [steps/prove.md](steps/prove.md) | every layer the change touches is green and the review's fixes are in |
| 5. Ship | [steps/ship.md](steps/ship.md) | the PRs are merged |

A step ends only where something outside the work has to say yes: a person's approval, a green run or a merge. Between
two such points everything happens inside the step, and the step decides what applies.

To move to the next step:

1. Call `step_check` with the work item and the step you are leaving. With `ok: false`, fix each listed problem, then
   call it again. Never edit `state.md` to get past a refusal.
2. Call `state_write` with the new `step:` and any changes to `parts:`, `skipped:`, `branches:` or `docs-pr:`.
3. Rewrite the work item comment (below) and `now.md`.

## Parts

`parts:` in `state.md` lists what the plan includes: `acceptance-criteria`, `design-doc`, `adr`, `rows`, `plan`,
`platform-tests`, `review`. Understand chooses them and writes one line of why for each skipped part into `skipped:`.
Every later step checks the plan against what it finds and against the diff. Parts are only added, never removed:

- a bug with no row behind it adds `acceptance-criteria` and a question to the PO;
- a change that touches a flagged path of the profile adds `review`;
- a change to a contract adds `platform-tests`.

Add a part through `state_write`, with a line in `now.md` saying what you found.

## Hotfix

`/story <id> hotfix` is the one case the developer names by hand. The order is Understand, Build, Prove, Ship, then
Requirements as the catch-up. The fix PR does not wait for approvals. Build starts with a failing test that shows the
harm, then the smallest fix. Prove runs the touched layers and one review of the diff. Ship opens the PRs and says in
each body that the rows and records follow. Then Requirements runs: the row the fix needs, any ADR, the change record,
the approvals. `step_check` with `step: requirements` applies the approval refusals at that point and never before it.
Set `hotfix: no` only after the catch-up passes it.

## The work item comment

The shared state lives in one comment on the work item, so any developer on any PC can resume. Use the tracker MCP
server: `wit_work_item` (`list_comments`) finds the comment that starts with `Workflow state (story-workflow)`;
`wit_work_item_comment_write` (`add` the first time, `update` after) writes it. Rewrite it at every step move from
[../../templates/workflow-state-comment.md](../../templates/workflow-state-comment.md). To change a tag, read the work
item's tags with `wit_work_item` (`get`), merge, and write the whole merged list with `wit_work_item_write` (`update`).

If `update` fails, add a new comment and say so in `now.md`. Show the developer the text before the first post; after
that, post at step moves without asking.

## Agents

Hand work to agents through your task tool, in parallel when parts are independent (one implementer per repo). The
`orchestrating-subagents` skill holds the brief format. Every hand-off carries:

- the work item id;
- the requirement rows the agent works from, word for word;
- the paths it owns, and only those;
- the repo's commands from the profile's Commands table, and the names of the repo's skills for this step from the
  profile's Repo skills by step table (the agent loads them);
- the instruction to end its report with a `Lessons:` line.

A subagent starts without this chat and without the repo's own instructions, so a brief never says "as discussed".
Copy each report's `Lessons:` line into `ledger.md` through `ledger_append`.

## Repo skills

The plugin owns the method. A repo's own skills own how code and tests are written in that repo. In each step, take the
rows of the profile's Repo skills by step table whose Step cell matches and whose Paths cell matches a file you are about
to touch, and put those skills' names in every brief for that work. A step with no matching row uses only the plugin's
skills.

## Working files

`state.md`, `now.md`, `ledger.md`, `plan.md`, `changes.md` and `questions.md` live in `workRoot/<id>/`, created by
`work_start` from [../../templates/](../../templates/). Write `state.md` through `state_write` and `ledger.md` through
`ledger_append`; edit the others directly. Rewrite `now.md` whole at every step move and whenever you stop: where it
stands, the next step, the open questions.

## When the run ends

After Ship's merges (for a hotfix, after the Requirements catch-up), call `work_finish`, set `step: done`, and follow
[steps/lessons.md](steps/lessons.md). The run is
over when the developer has seen every lesson sorted.

## Rules

- The developer sees the text before you post to the tracker for the first time, open a PR or an issue, or send
  anything on their behalf.
- Never read env files or folders called `environments`.
- Facts come from the work item, the profile and the repos; ask the developer only for what none of them holds.
- Write every text a person reads with the `writing-plainly` skill.
