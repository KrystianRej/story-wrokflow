# Step 4: Prove

Ends when: every layer the change touches is green, no requirement test is skipped, the review's fixes are in, every
`red:` in `ledger.md` has a `green:` for the same row and repo, and `step_check` with `step: prove` returns `ok: true`.

## 1. Run the layers

Hand the `test-runner` agent the profile's commands for each layer the change touches: `test-unit`, `test-component`,
`test-route`, `test-database`, and `test-platform` when a capability row changed or a path flagged `contract` or
`layouts` was touched. The `test-layers` skill says which layers a row needs. Run each repo's `lint`, `typecheck` and
`trace-required` too. The agent sorts every failure into product, test, environment or flaky, with evidence.

A product failure goes back to Build for its row: a failing test first, then the fix. A skipped requirement test counts as
a failure. Nothing is bent to pass: no test loosened, no skip added.

## 2. Mutation, for risky code only

On the changed lines of code that handles money, authorisation, concurrency or erasure, run the repo's mutation tool if
its profile names one. Read each surviving mutant: a real gap gets a test seen red first; a survivor that is not a gap
is ruled in `ledger.md` as `ruling: <what> · <why> · <cost if wrong>`.

## 3. One review round

When `parts:` has `review` (rows changed, a flagged path was touched, or the change is risky):

1. Hand the `reviewer` agent the diff, the rows it serves and the repo's skills for Prove from the profile. It never
   sees the implementer's report.
2. It returns findings ranked. Each is fixed starting with a failing test, by the `test-writer` then the
   `implementer` agent, in one fix wave.
3. A second look follows only when a fix touches flagged code or a seam, or departs from the finding it answers: one
   scoped re-review of that fix, briefed with the finding as a question without its answer.
4. A finding of low weight earns no round. Anything you decline goes in `ledger.md` as a `ruling:` line.

With no `review` in `parts:`, say in `now.md` that none was owed.

## 4. Record

Every `red:` needs a `green:` for the same row and repo. The `test-runner` agent records them from its runs on a clean
tree (see the `test-first` skill, "Ledger lines"); where a row has none, hand it to that agent. Run each repo's trace
check in required mode (`trace-required`). Write the lessons from this step into `ledger.md` as `lesson:` lines.

## Check

Call `step_check` with `step: prove`. It refuses a `red:` with no matching `green:`. Fix, call again, then move on.
