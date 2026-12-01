# Step 3: Build

Ends when: the tests pass, every `rule-row:` in `ledger.md` has a `red:` line for the same row and repo, no recorded
test has changed assertions without an `unlocks:` line, each row of `approved-ac.md` is in the capability file word for
word under a real ID, each repo's trace check is green (the profile's `trace-required` command), and `step_check` with
`step: build` returns `ok: true`.

## 1. Copy the approved rows in

Before any test: copy each approved acceptance criterion from `approved-ac.md` into the capability file named by the
profile (`capability-files`), with the next free ID of its prefix, the wording unchanged. Then replace each `AC-n` in
`approved-ac.md` with its new ID: only the ID cell changes, and every other cell stays as approved. Replace the `AC-n`
labels in the work item's examples table with the real IDs too. Add `rule-row: <id> · <repo>` to the ledger for every row with a rule or
a computed value (a row about layout only is tested after the code and takes no `rule-row:`). Then write the
technical rows each repo needs, each naming the capability row it serves, using the `writing-requirements` skill.

## 2. Plan the parts

With the `plan` part, write `plan.md`: one entry per task with its repo, the rows it serves, the paths it owns (no path
owned twice) and the order. Split the work into parallel parts when it spans repos: one implementer per repo, each with
its own paths. Use the `orchestrating-subagents` skill for briefs and ownership, and `state_write` the branches.

A contract change across repos goes expand, migrate, contract: first add the new field or route beside the old one,
then move the readers to it, and only then drop the old one, each as its own PR that can be deployed and undone alone.
Say which repo ships which step in `plan.md`.

## 3. Tests first, then code

For each repo, load the repo's skills for this step from the profile's Repo skills by step table, plus the plugin's
`test-first`, `writing-tests` and `test-layers` skills. A bug starts with `diagnosing-defects`: the regression test
names the bug's row and has its red recorded.

1. Hand the rows with a rule or a computed value to the `test-writer` agent. It writes the tests (the row ID in each
   test title) and stubs, commits them, runs them and records each `red:` line itself. The `test-layers` skill says
   which of the five layers proves which kind of row. A load error or a pass in its report goes back to it.
2. Hand the red tests to the `implementer` agent, which owns only the production files of the brief. It takes one test at
   a time and refactors on green. The tests are locked: if the implementer reports that a test is wrong, decide from
   the row, then append `unlocks:` through `ledger_append` and fix the test through the test writer.
3. Commit the implementer's files, so the tree is clean. Hand the rows to the `test-runner` agent with the repo's test
   command from the profile. It records the `green:` lines, with that commit. The line formats are in the `test-first` skill, section "Ledger lines".
4. Run the repo's trace check in report mode (`trace-report`) and fix what it lists.

A row about layout only is tested by the implementer along with its code, with no red required.

## 4. A new component or state

Add its catalogue entry, one per state, and a demo per state, in the same change as the component. Use the repo's skills
from the profile for the component's code and tests.

## 5. Things found on the way

| Found | Do |
| --- | --- |
| A bug in the code: it breaks a row that exists | a failing test naming the row first, then the fix; no step goes back |
| A gap: wrong behaviour, but no row covers it | a new row with the next free ID and a question to the PO if the right behaviour is unclear; then the test and the fix |
| The owner or PO changes what they want | the approved row changes only with a new approval: go back to Requirements for that row, add it to `parts:` if missing |
| A contract path or other flagged path touched | add `review` (and `platform-tests` for a contract) to `parts:` |

Write each gap, bug and change in `changes.md` (before, after, who asked, basis).

## 6. Proof by risk

| The change | Test first | Run before moving on | Review |
| --- | --- | --- | --- |
| Copy, spacing or style | none, unless the text is the rule | the touched component's tests | none |
| Behaviour fix in unflagged code | a red test at the cheapest layer that can catch it | the touched layers | none unless the fix departs from its finding |
| Fix in money, auth, concurrency or erasure code | a red test and a held-out case | the touched layers | one scoped re-review of the fix |
| New capability or state | tests first for its rules and computed values | the touched layers | at Prove |

## Check

Call `step_check` with `step: build`. It refuses a `rule-row:` with no `red:`, a recorded test whose assertions changed
without an `unlocks:` line, and a row of `approved-ac.md` that differs from the capability file or still has an `AC-n`
ID. Fix what it lists, run it again, then move on. Rewrite `now.md` and the work item comment.
