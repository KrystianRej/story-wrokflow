# Agent brief template

Fill every `<...>`; delete a section only where its condition says so. Requirements and exact values live in the files
you point to, not pasted here. Write the brief to a file in the working folder and name that file in the `task` call.

```
You are working in <repo>: <one line on where this task fits>.
Work item: <id>
<Seat line, only for the test seat: "Seat: tests", alone on its line.>
Work in the checkout as it is. Do not stage or commit, except a test-writer, which commits its tests before recording
reds. List every file you changed in your report.

## Use first
<writing-tests, if you write or run tests>, <test-first, for the test seat and the implementer>, <the repo's own skills
for the paths you own>. Bare skill names, comma separated.

## Task
Read <spec, rows file or plan, section> first: it is your requirement, with the exact values to use verbatim.
Rows to prove: <row IDs, with the file that holds them>.
Decided already (do not reopen): <rulings and interfaces from earlier work, verbatim>.
Patterns to copy: <path: function>.
Profile: <abs path of the repo's profile file>. Repo: <abs path>.

## The diff                                          [review only]
The change set is <path>/<task>.diff: read it, and do not rebuild it from git.
Give the requirement sources and rulings. Never give the implementer's report or its claims.

## You own
Owns: `<exact path or glob>`, `<...>`
Locked tests the task must change, one line per file: "Unlocks: <path> <the row, ADR or design line that shows the
test is the wrong side>".
Edit nothing else. If you must, stop and report why.
Never read env files or any environments folder. Pass each search an exclusion for them.

## Rules
- Start no agents unless this brief names how many.
- Tests: <which commands from the profile, workers capped> | <run none; only the type check and lint on your own files>.
- <Repo rules: the lint command, comments, docs, what never to touch.>

## Report
Your final reply is the report. Open with:
Status: DONE | DONE_WITH_CONCERNS | BLOCKED | NEEDS_CONTEXT
Files: <the files you changed>
Tests: <one line>
Concerns: <or none>
Then one line each:
- each command you ran (tests, type check, lint) with its real result line;
- for each new or changed test, how you saw it fail on the old code, and the failure line;
- for each row the task covers, the file and function and the test title that proves it, or "no test" and why;
- where you departed from this brief and why; what you could not verify.
End with `Lessons:`, one line per problem that will recur, or `Lessons: none`.
Deliver your report before you stop.
```

## Lines with a fixed form

Each goes alone on its line.

- `Seat: tests` marks a task as the test seat's: write the tests and stubs from the rows, and leave the code to the
  implementer. The `test-writer` agent takes it.
- `Unlocks: <path> <reason>` lets the agent edit a locked test. A file with no such line stays locked.
- `Round: 1` marks a review brief as the scoped re-review of a fix wave: the reviewer reads only the fix diff and answers
  the findings it covers, each as a question without its answer.
