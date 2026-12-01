---
name: test-first
description: 'Test-first work for a part with rules, computed values or flagged rows: the test-writer agent writes tests from the rows, a red is recorded at an assertion, tests stay locked, the implementer takes them green one at a time, then refactors on green. Use when building or fixing code test-first, writing a brief for either agent, or judging a red or green run.'
---
source: mattpocock/skills@d1478fcb140db0b93c0c8df17bcfd311844749d0 skills/engineering/tdd/SKILL.md
Adapted from Matt Pocock's skills, MIT licence (see [THIRD-PARTY-NOTICES.md](../../THIRD-PARTY-NOTICES.md)).

# Test-first

The tests come from the requirement rows, a run sees them red and records it, the implementer cannot touch them, and
it takes them to green one at a time. [tests.md](tests.md) shows good and bad tests; [mocking.md](mocking.md) says
where to mock. The method for writing any test is the `writing-tests` skill; read it first.

## The two seats

The test seat is the `test-writer` agent. It runs for a part that has rows with a rule, a computed value or a flagged
path (the ledger's `rule-row:` lines mark them). A part with no rule rows has no test seat: the implementer writes
the tests with its code, and nothing is locked for that part.

The test-writer reads the rows, the ADRs, the design doc, the glossary (the profile's `glossary` key), the contract and the plan's
interfaces. For a changed behaviour it reads the current tests and public signatures, never the body under test. It
writes the case list, the tests and the stubs. The `implementer` agent owns production files only.

Keep one test-writer batch to the rows of one part, so it stays narrow. Writing a part's tests before its code is
deliberate here: the rows are the defence against tests for behaviour somebody imagined.

## The test list

The test-writer derives the cases from the rows with `writing-tests` section 3 and its `references/test-design.md`:
the list comes before the first test. Three rules govern where an expected value comes from.

1. No expected value without a source. Each new test's expected value comes from a row, an ADR or the design doc,
   and the row's ID is in the title. Where the value follows from a rule instead of being written in the row (a
   rounding, a date), the test still writes the literal, and the report says which rule gives it.
2. A case whose expected value has no source is a gap. Report the case, the question and your recommended answer in
   `questions.md`, and write no test for it. The `story` skill settles the gap with a row when an existing rule or
   convention answers it; otherwise the developer answers.
3. The implementer's code must still do something for every input. Where it decides something no row or test says, it
   writes the decision in its report's `Assumed` line, and the reviewer reads that line against the rows.

Each seam the plan names gets one line: what a test at that seam catches and what it misses. A seam is the public
boundary a test observes behaviour at. Tests live at seams, never against internals. The plan fixes the seams, so an
agent that needs another asks the developer.

## A clean red

Red means the test reached its assertion and the assertion failed. Stubs get it there: the plan's signature and a
neutral return (empty, null, zero, the input unchanged), with no logic. These are not red: a load or compile error, a
hook refusal, a 404, an action timeout, a test file that failed to run, a throw before the first assertion.

The test-writer runs the tests with the profile's command for the layer (`run_repo_command`), reads each failure, and
records each title that failed at an assertion as one `red:` line through `ledger_append` (see Ledger lines below).
The commit is the one that holds the tests and stubs. The lock check reads the test file at that commit, so commit
the tests and stubs first (only those files), then run, then record. A title that failed for another reason is
reported with its first error line and has no `red:` line.

A recorded red is required for tests of rules, computed values, bug fixes and flagged rows. A layout or copy test
carries none; its reviewer asks whether it fails without its fix. The Build exit check refuses a `rule-row:` line
with no `red:` line for that row and repo.

A new test that needs a red and passes on the old code tests existing behaviour or nothing, and is a finding. The one
exception is a characterization test, which the brief names as such and which the ledger notes with the word
"characterization", the row ID and the title.

## Locked once red

A test file with a `red:` line is locked. The Build exit check compares its assertion lines at the red's commit with
the lines now and refuses any difference unless the ledger has an `unlocks:` line for that file, whose reason is the
row, ADR or design line that shows the test is the wrong side.

The lock covers the test files, their snapshot files and the fixtures they read. When the test is the wrong side,
the fix goes to the test-writer with an `unlocks:` line, and the implementer that met the problem edits nothing. The
reviewer reads every `unlocks:` line against its reason.

## Green and refactor

One red test at a time: the least code that passes it, then that test's file again. When the row's tests pass, run
the tests of the layers the change feeds. Then refactor on green, rerun the row's tests, and keep a structural change
(a move or a rename) in its own commit.

The code is a general solution for every input. It never branches on a test's input, copies an expected value from a
test, checks whether it runs under test, or overrides equality to make an assertion pass.

## Stop rules

Stopping is a correct result, and each stop ends the row with a status and the evidence.

- The same failure line after three changes: BLOCKED, with the line and what was tried.
- A test that could pass only by special-casing or hard-coding, or that contradicts its row: BLOCKED, with the row's
  text and the assertion.
- A case the code must decide that no row or test settles: DONE_WITH_CONCERNS, with the question and a
  recommendation.

## Never change

The tests in the red record, their snapshots, and the fixtures and seeds they read. The test and runner
configuration: timeouts, retries, coverage and mutation thresholds, which tests the runner picks up. The rows, ADRs
and design the tests come from. The plugin's hooks and the repo's CI workflows.

The `test-smells` hook refuses the usual shortcuts in a test file: a focused test, a skip without a reason, a fixed
wait, a forced click, retries, an empty assertion count, a mock of the file under test. A line ends in
`// smell-ok: <reason>` only when the reason is real.

## Oracles the implementer did not shape

For flagged rows (money, auth, compliance, concurrency, erasure) the test-writer keeps two or three boundary cases out
of the first batch and lists them. It writes them after the implementer reports, the test-runner runs them as their
own run, and a failure is a finding. Mutation runs on changed flagged lines (`writing-tests/references/mutation.md`).

## Ledger lines

`ledger.md` holds one entry per line, added only through `ledger_append`, which checks the format. Each format below is
indented four spaces here so that no line of this file starts with a kind; the ledger line itself starts with its kind.

    red: <row-id> · <test file, repo-relative> · <test title> · <commit> · <ISO date> · <repo name>
    green: <row-id> · <test file> · <commit> · <ISO date> · <repo name>
    unlocks: <test file> · <repo name> · <reason>
    approval: <acceptance-criteria|design-doc> · <who> · <link> · <ISO date>
    rule-row: <row-id> · <repo name>
    ruling: <what> · <why> · <cost if wrong>
    lesson: <what happened> · <rule> · <where the rule belongs>

A `rule-row:` marks a row with a rule or a computed value, and needs a `red:` before Build ends. Other lines in the
ledger are free notes.

Who writes each kind:

- `red:` is written by the `test-writer` agent, which commits its tests and stubs first and records each red with that
  commit.
- `green:` is written by the `test-runner` agent, from a run on a clean tree.
- `approval:`, `rule-row:` and `unlocks:` are written by the story skill, from the developer's word.
- `ruling:` and `lesson:` are written by any agent.

## Bad tests

- Implementation-coupled: mocks internal collaborators, tests private methods, or verifies through a side channel
  such as querying the database instead of using the interface. The tell: the test breaks on a refactor that keeps
  the behaviour.
- Tautological: the assertion recomputes the expected value the way the code does, so it passes by construction.
  Expected values come from an independent source: a literal, a worked example, the row.
