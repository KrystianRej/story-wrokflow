# Moving and customizing the plugin

This repo is the starting version. The team will move it into its own organisation and adapt it there. Nothing in the repo names the repo it lives in: install commands use `<owner>/<repo>`, and the plugin files its lesson issues in whichever repo the team added as the marketplace. So the move itself needs no find-and-replace.

## Move

1. Create the new private repo inside the organisation, then push the whole history so the commit hashes in the change records stay valid:

   ```powershell
   git clone --mirror <old repo URL> story-workflow.git
   cd story-workflow.git
   git push --mirror <new repo URL>
   ```

2. In the new repo, replace `@<maintainer>` in `CODEOWNERS` with a GitHub login or team.
3. Create the `lesson` label. The issue template and the Lessons step both use it.
4. Give each developer `<owner>/<repo>` for step 1 of [install.md](install.md). Or have an enterprise owner add it to `extraKnownMarketplaces` in managed settings.
5. Run the checks once in the new clone. All three must pass:

   ```powershell
   node --test "plugins/story-workflow/scripts/**/*.test.mjs" "plugins/story-workflow/mcp/**/*.test.mjs" "tools/**/*.test.mjs"
   node tools/check-links.mjs
   node tools/check-names.mjs
   ```

6. Run [day-one-tests.md](day-one-tests.md) on a real Copilot install before the team uses the plugin.

CI (`.github/workflows/check.yml`) runs the tests and the link check on Ubuntu and Windows and needs no secrets. The name check runs only locally.

## Customize

Write the requirement row first, in `docs/requirements/`. Then change the code and its tests, and update the section of [CONTRACTS.md](CONTRACTS.md) the change touches.

| To change | Edit |
| --- | --- |
| A repo's commands, risky paths, test layers, skills per step, PR rules or lessons | That repo's profile in the docs repo, `workflow/profiles/<repo>.md`, started from `plugins/story-workflow/templates/repo-profile.md` |
| What a step does or when it may start | `plugins/story-workflow/skills/story/steps/` and the step check in `plugins/story-workflow/scripts/` |
| What a hook allows or denies | `plugins/story-workflow/scripts/hooks/`, `com.github.copilot/hooks/hooks.json` and CONTRACTS section 9 |
| Rules every agent reads | `plugins/story-workflow/com.github.copilot/rules/` |
| An agent's job or tools | `plugins/story-workflow/com.github.copilot/agents/` |
| A story, plan, ledger or change-record format | `plugins/story-workflow/templates/`; tests run the shipped templates, so run the suite after |
| The tracker | Step 2 of [install.md](install.md) and the tracker calls in `skills/story/steps/` |
| A skill adapted from upstream | The skill itself, keeping its `source:` line; `node tools/upstream-check.mjs` lists later upstream changes |

The repo keeps product, service and company names out of its files. Once it is private to the organisation, the team may decide to drop that rule. If it does, delete `tools/check-names.mjs` and its test, rows SW-FR-NAMES-1 and SW-FR-NAMES-2, the names bullet in [CONTRIBUTING.md](../CONTRIBUTING.md), and the names line in `skills/writing-skills-and-agents/references/house-rules.md`.

## Bump the version

Raise `version` in both `plugins/story-workflow/plugin.json` and `.github/plugin/marketplace.json` for each release, so `copilot plugin update` and the editor offer it.
