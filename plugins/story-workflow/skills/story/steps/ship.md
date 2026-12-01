# Step 5: Ship

Ends when: the PRs are merged, the work item comment says so, and `step_check` with `step: ship` returned `ok: true`
before the PRs were opened. Then follow [lessons.md](lessons.md).

## 1. Last check before the PRs

Call `step_check` with `step: ship`. It repeats the Build comparison: each row of `approved-ac.md` is in the capability
file word for word under a real ID. A difference means someone changed an approved row; stop and ask the developer to
get a new approval or restore the text. With `hotfix: yes` the fix PR does not wait for approvals: the order is Ship
first, then Requirements as the catch-up, and `step_check` with `step: requirements` applies the approvals afterwards.

## 2. The change record

Fill [../../../templates/change-record.md](../../../templates/change-record.md) from `changes.md`, `ledger.md` and the
test runs: why, what changed (row IDs, ADRs, the code parts), the tests with their red and green commits, the review
or "none owed", the rulings, the way back, and the two risk lines. The record goes into the PR body of each repo, or as
the whole body when the repo has no PR template. Write it with the `writing-plainly` skill.

## 3. The PRs

For each repo, read the profile's PRs and commits table:

- `pr-template`: fill the template at that path; put the change record where its sections allow.
- `pr-title-rule`: the title follows it.
- `commit-hook-writes-ab`: `no` means every commit message needs the `AB#<id>` link to the work item; `yes` means the
  hook adds it, so do not.

Each PR body lists the row IDs and, for each, its red and green runs from `ledger.md`. For a contract change across
repos, one PR per expand, migrate or contract step, in the order of `plan.md`. Show each PR title and body to the
developer, then open it with `gh pr create`. Record the URLs in `state.md` (`branches:` stays; add the PR links to
`now.md` and the work item comment).

## 4. The docs repo PR

When an ADR, a design doc or a feature doc changed, one docs repo PR holds them all: the same one opened at
Requirements, or a new one. Use the `domain-docs` skill for the format. Add the feature doc now: it links to the
capability rows and never restates a rule. A rule written in prose here and in a row is a defect; keep it in the row.

## 5. The work item

Update the work item comment with `Step: ship`, the PR links, and `Next: merge`. Show the developer the text first if
it is the first post.

## 6. Merge

The developer merges. Wait for it. When every PR is merged, set `step: done` through `state_write`, call `work_finish`,
and update the comment to say the work is done. With `hotfix: yes`, set `step: requirements` instead and run
[requirements.md](requirements.md) as the catch-up; `step: done`, `work_finish` and `hotfix: no` follow once its check
passes.

## Check

Run `step_check` with `step: ship` before step 3, and again at step 6 if the code changed after it.
