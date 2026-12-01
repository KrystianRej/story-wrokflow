# Repo profile: draft it, or check it

Ends when: each repo the work touches has a profile in the docs repo at `workflow/profiles/<repo>.md`, merged or in an
open docs repo PR the developer confirmed, and `profile_check` returns no stale entry for it.

The profile holds the repo's facts: commands, requirement settings, flagged paths, repo skills by step, PR rules and
repo-only lessons. Its format is in `docs/CONTRACTS.md` section 6 and the template
[../../../templates/repo-profile.md](../../../templates/repo-profile.md) has one example row per table.

## A profile exists

Call `profile_check` with the repo path and the profile path (`docsRepoPath` plus `workflow/profiles/<repo>.md`). It
returns each path, glob or command that matches nothing. Report each to the developer as `<section>: <value>: <why>`.
Fix the ones you can confirm in the repo; for the rest, ask. A fix goes into a docs repo PR.

## No profile: draft one

1. Read these in the repo root, skipping any file or folder named `.env*` or `environments`: `package.json` (scripts,
   workspaces), `nx.json`, every `project.json` (targets), the top-level folders, `.github/skills`, `.github/agents`,
   `.github/pull_request_template.md`, and `.husky/`. Use the editor's search tool or `git grep`; there is no `rg`.
2. Fill each table:
   - `## Commands`: the install, build, lint, typecheck and test scripts, each as the command a developer types (for
     example `npm run test`, or `npx nx test <project>`). Name each test layer's command for the layer it runs. The trace
     check goes in as `trace-report` and `trace-required`; a repo with none gets the rows left empty and a note.
   - `## Requirements`: where the requirement index and row files live, the ID prefixes, proof layer names, test globs,
     how a test title names a row, the row length limit, the bug ticket format. Read an existing row file to learn them.
     The capability keys name where the capability files live for this repo.
   - `## Flagged paths`: the OpenAPI contract, migrations, layouts and the synthetic layout catalogue, a component's
     public API, translations.
   - `## Repo skills by step`: one row per skill or agent found under `.github/skills` or `.github/agents`: the step it
     serves, the paths it applies to, and when to use it. Read each skill's description to choose the step.
   - `## PRs and commits`: the pull request template path, the title rule if the template or the contributing file
     states one, and whether `.husky/` writes `AB#<id>` into commit messages.
   - `## Lessons for this repo`: empty at first.
3. Mark any value you could not read from the repo as `ask` and ask the developer for each, one question per value, with
   your best guess as the recommendation.
4. Save the draft to `workflow/profiles/<repo>.md` in the docs repo on a new branch. Show it to the developer, then open a
   docs repo PR with `gh pr create`. Continue the work with the draft in place; the merge is not needed to go on.
5. Run `profile_check` on the draft; fix each stale entry before you leave this part.

Example table row, in the profile's own format:

| Name | Command |
| --- | --- |
| `test-unit` | `npm run test -- --runInBand` |
