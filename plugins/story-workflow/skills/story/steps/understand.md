# Step 1: Understand

Ends when: the developer confirms or overrules the plan in one line, `state.md` has `repos:` and `parts:`, and
`step_check` with `step: understand` returns `ok: true`.

## Do

1. Read the work item and its parent with the tracker MCP server (`wit_work_item` `get`; `list_comments` for the
   discussion). Note the type (user story, technical story, bug), the acceptance criteria if any, the examples table if
   any, and every open question.
2. Find the repos and paths the work touches: search the repos for the screens, components, routes and contract names the
   work item uses. Record each repo's name, absolute path and branch in `state.md` with `state_write` (`repos:`, `branches:`),
   then call `work_start` again with the same id and the repo paths, so `active.json` names every repo. Work on a new
   branch per repo, named as the profile's PR rules ask, or `<id>-<short-name>` when it has none.
3. Check each repo's profile: follow [profile.md](profile.md). The profile gives you the commands, the flagged paths
   and the repo skills for every later step.
4. For a bug, find the row it breaks. Use the `finding-requirements` skill with the profile's `index` and `row-files`
   values. Found: note the row ID. Not found: the work item has no row behind it, which adds the part
   `acceptance-criteria` (Requirements drafts the row and a question to the PO).
5. Choose the parts with the table below and write them to `parts:`; write each skipped part with one line of why to
   `skipped:`. `state.md` starts empty, so also set `type:` (from step 1) and `parent:` (the parent's id, or none) with
   `state_write`.

| Part | Include when |
| --- | --- |
| `acceptance-criteria` | a user story, or a bug with no row behind it |
| `adr` | a decision is open that the `domain-docs` skill's three-question test calls worth an ADR |
| `design-doc` | a big story: a new capability, a contract change, or work in all three repos |
| `rows` | the change alters behaviour a row states or adds behaviour (almost always; skip for a refactor, a dependency bump, a copy change no row quotes) |
| `plan` | the work spans repos or has more than three independent tasks |
| `platform-tests` | a capability row changes, or a path flagged `contract` or `layouts` is touched |
| `review` | rows change, or a flagged path is touched, or the change is risky in a way you can name |

6. Say it in a few lines to the developer: the repos and paths, the parts that apply and why each skipped part does not.
   Example: "Row FR-X-12 describes it; skipping the design, the ADR and the review." Wait for the answer. An overrule
   changes `parts:` and `skipped:`; a part the developer adds is added, never one removed later.
7. Write `now.md` and the first work item comment from the templates.

## Check

Call `step_check` with `step: understand`. It refuses when `repos:` is empty or `parts:` is missing. Fix and call
again, then move on as the main skill says.
