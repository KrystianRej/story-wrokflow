# Mutation testing

A mutant is a small change to the code (a `<` turned into `<=`, a call removed, a constant changed). A test suite that
stays green on a mutant would also stay green on that bug. Mutation shows which assertions are missing. Coverage only
shows which lines ran.

## When

On the changed lines of code under a flagged path (money, concurrency, auth or erasure; the profile's Flagged paths
section), once, in Prove, before the final review. Other code runs it only when a brief asks. The repo's own skills
name its mutation tool and the command for changed lines. Where the tool allows it, run one mutant per changed line.

## The target

Every survivor is a finding, and it is read. A survivor that shows a real gap gets the test that kills it, seen red
on the mutant, with the row's ID in its title. When the test cannot be written because the code is wrong, that is a
defect: fix it from the red test. A survivor that is no gap is dismissed with a reason in the work item's ledger as a
`ruling:` line: why no input can tell the mutant from the code, or why the behaviour it changes is not the row's to
guard.

Read the survivors as a map. Rank them by risk (authorisation, money and validation first, then clusters in one
function) and read the code behind each cluster against its requirement, because a survivor often sits beside a real
defect.

## Keep it narrow

- Changed lines only. A run over a whole repository can take hours.
- The narrowest specs: point the tool at the specs that exercise the file, not the whole suite.
- One run at a time on the machine, with the worker cap the repo's skills give.
- A timeout is inconclusive. Rerun that mutant with a longer limit or narrower specs.

## Before calling a mutant equivalent

Equivalent means no input can make the mutant behave differently from the code. Check in order:

1. Types. What values each variable can hold: an unsigned number, a boolean or an enum often makes two operators the
   same.
2. Reachable. Some execution reaches the mutated line. Dead code is equivalent and usually worth deleting.
3. Used. The changed value is read later. A value nobody reads has no observable effect.
4. Same results. Across every input the types allow, the code and the mutant return, store, emit and throw the same
   things.
5. Try to tell them apart. Build a concrete input that separates them: boundaries, extremes of each type, the
   domain's edge cases (a zero amount, a limit exactly reached, two requests at once). If you find one, the mutant is
   not equivalent, and that input is the missing test.

A check you cannot settle leaves the mutant unresolved, with the evidence that is missing. Unresolved is neither
dismissed nor a proven gap; the developer rules on it in the ledger.
