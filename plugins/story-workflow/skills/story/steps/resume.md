# Resume a work item

Ends when: `state.md` holds the step, repos, branches and parts, `now.md` says where the work stands, and the developer
has confirmed the next step.

Start by calling `work_start` with the id and the repo paths from the comment, or from `state.md` if this PC has it. It
never overwrites a file, creates only what is missing and rewrites `active.json`, so the hooks act on this work item
from now on.

Three sources tell you where the work stands. Read all that exist, then compare.

1. The work item comment. Use `wit_work_item` (`list_comments`) and find the one that starts with `Workflow state
   (story-workflow)`. It holds the step, the parts, the skipped parts, the branches per repo, the approvals with
   links, the number of open questions and the next line. It is the only source every developer can see.
2. The working folder `workRoot/<id>/`, if this PC has it: read `state.md`, then `now.md`, then the end of
   `ledger.md`. It holds more than the comment (the red and green lines, the rulings).
3. The branches. For each repo and branch the comment names, run `git status`, `git log --oneline -10` and
   `git branch --list` in that repo. A branch that exists with commits tells you how far Build got.

## Rebuild

- Folder present: trust it for the ledger and the plan. Where it and the comment disagree on the step, ask the
  developer which is right.
- Folder missing (another PC): `work_start` has just created it from the templates. Write `state.md` from the comment with `state_write` (step, parts, skipped, branches, approvals as ledger
  `approval:` lines). Ask whether the OneDrive or other folder with the old working files is reachable; copy it in if so.
- Without red and green lines in the ledger but with tests in the branches: find each test named after a row and ask the
  `test-runner` agent to run it. A test that fails at an assertion counts as a recorded red only when the developer
  confirms the commit where it first failed; otherwise treat it as unrecorded and hand it to the `test-writer` agent
  to record before Build ends.
- Approvals missing from the ledger but present as links in the comment: add them with `ledger_append`.
- Branches missing locally: ask the developer whether to fetch them.

## Continue

Write `now.md`: where it stands, the open questions (count them in the work item's discussion), and the next step. Say it
to the developer in three lines and ask "Continue from <step>?". Then open that step's file and carry on. Call `profile_check`
for each repo, as at a start.
