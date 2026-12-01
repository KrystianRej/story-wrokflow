# Step 2: Requirements

Ends when: each approval the plan needs is in `ledger.md` as an `approval:` line with who and a link
(`acceptance-criteria` for the PO, `design-doc` for the tech lead when `parts:` has `design-doc`), the approved text
is saved in `approved-ac.md`, and `step_check` with `step: requirements` returns `ok: true`. From then on the acceptance
criteria are frozen.

A plan with none of the parts `acceptance-criteria`, `design-doc` and `adr` passes straight through this step: say so
in `now.md` and run the check.

## Acceptance criteria (a user story, or a bug with no row)

1. Hand the work to the `requirements-lead` agent, with the work item text, the profile's Requirements table and the
   repo that holds the capability files (the `capability-repo`, `capability-index` and `capability-files` keys). It
   writes the rows, and the `row-reviewer` agent checks them; the `writing-requirements`, `finding-requirements` and
   `reviewing-requirements` skills hold the method. Run `row_check` on each file it wrote.
2. Label the new rows `AC-1`, `AC-2` and so on in the draft. A changed row keeps the ID it already has. Check the
   existing capability files first so no row is written twice.
3. Settle what is open with the `settling-decisions` skill: the open decisions behind the criteria. Facts come from the
   work item, the profile and the repos. A decision only the PO or the tech lead can make goes into `questions.md`
   with a recommendation and who answers.
4. Write QA's examples table (Given, When, Then, Proves, From) in the work item's discussion or the story, citing the
   labels in Proves. QA completes it; the developer tracks what is missing.
5. Show the draft to the developer. On their OK, post it to the work item with the tracker MCP server
   (`wit_work_item_comment_write` `add`). Open questions stay in the work item's discussion; `now.md` counts them.
6. For a bug with no row: draft the one missing row and a question to the PO ("Is this the intended behaviour?") with a
   recommendation. The bug is fixed in Build against that row once the PO answers.

## ADR and design doc

- An ADR: use the `domain-docs` skill with the docs repo's folders, format and numbering. Write it only for a decision
  the skill's three-question test says is worth one.
- A design doc, for a big story only: the `domain-docs` skill's design doc template. For the module and seam design,
  use the `designing-modules` skill. The doc links to rows and never restates one.
- Open one docs repo PR for the ADR and the design doc. Record its URL in `state.md` (`docs-pr:`).

## Approval

The PO approves the acceptance criteria and the tech lead approves the design doc, where one is in the plan, in a work
item comment, a PR review or a meeting note. The developer gives you the link and the name. For each approval call
`ledger_append` with `approval: <acceptance-criteria|design-doc> · <who> · <link> · <date>`.

When the criteria are approved, copy their exact text, one row per line in the capability file's table format, into
`approved-ac.md`, and set `approved-ac: approved-ac.md` through `state_write`. After this the text is frozen: a wording
change goes back to the PO as a new approval, never an edit.

## Check

Call `step_check` with `step: requirements`. It refuses when `parts:` has `acceptance-criteria` and no `approval:
acceptance-criteria` line, or has `design-doc` and no `approval: design-doc` line. It applies to a hotfix too, but a hotfix runs this step
after Ship as the catch-up, and its fix PR never waits for these approvals.

Wait for approvals by stopping: write `now.md` with who must answer and what, update the work item comment, and tell the
developer that `/story <id>` continues once they have approved.
