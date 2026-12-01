# Contributing

The maintainer (CODEOWNERS) reviews and merges every change. Any developer can open one.

## How a lesson becomes a change

1. Each step and each agent report writes `Lessons:` lines into the work item's `ledger.md`: what happened, the rule that would have prevented it, and the file the rule belongs in. `Lessons: none` is a valid line.
2. At the end of a run, Ship sorts each lesson and you confirm the sorting. A one-off is dropped. A trap that holds in one repo becomes a row under "Lessons for this repo" in that repo's profile, through a docs repo PR. A fault in the method goes to this repo.
3. `/story` searches the open issues labelled `lesson` first. A lesson already reported gets a comment with the new evidence, which is its count. A new one gets an issue from the [lesson template](.github/ISSUE_TEMPLATE/lesson.md).
4. A lesson seen twice, or once with a clear fix, gets a PR. Open it yourself or ask `/story` to draft it. The PR changes the skill, agent, check or template the lesson names, cites the issue, and passes CI.
5. The maintainer merges it, or turns it down with a reason on the issue. A turned-down lesson comes back only with new evidence.

The plugin never posts an issue, comment or PR without showing you the text first.

## Writing rules

The full list is section 3 of [docs/CONTRACTS.md](docs/CONTRACTS.md). The ones that catch people:

- The reader is a Copilot agent on Claude Sonnet, on Windows, in PowerShell, without `rg`. Use PowerShell, `node`, `git` and `gh`.
- A `SKILL.md` has `name` and `description` in its frontmatter, about 200 lines at most, and every step ends in a result an agent can check. Longer material goes to `references/`.
- A rule lives in one file; others link to it.
- No product, service, host or company names, no decision or story IDs. Use the generic words: the component library, the host app, the BFF, the upstream service, the docs repo, the tracker, the work item.
- Plain prose: no em or en dashes, no bold label on every bullet, no "not X but Y", no closing one-liners.

## Adapted skills

A skill copied from `mattpocock/skills` carries, under its frontmatter, one `source: mattpocock/skills@<sha> <path>` line per source file and the line `Adapted from Matt Pocock's skills, MIT licence (see THIRD-PARTY-NOTICES.md).` Build from the commit on the `source:` line, never from a local copy.

To see what changed upstream since each skill's source commit:

```powershell
node tools/upstream-check.mjs
```

Take a later upstream change on purpose, in a PR that updates the `source:` line.

## Checks

The name check refuses banned product, service and company words. The list is never in the repo. It runs locally only, before you push, and reads `~/.story-workflow/banned-words.txt` (one word or phrase per line) or the `BANNED_WORDS` variable. CI does not run it.

```powershell
node tools/check-names.mjs
node --test "plugins/story-workflow/scripts/**/*.test.mjs" "plugins/story-workflow/mcp/**/*.test.mjs" "tools/**/*.test.mjs"
```

Both run in `.github/workflows/check.yml` on every pull request and push to `main`. They need Node 22 or later and no npm install.

## Releases

A merge that changes the plugin bumps the version in two places: `plugins/story-workflow/plugin.json`, and `.github/plugin/marketplace.json` (both the plugin entry and `metadata.version`). Add one line to `CHANGELOG.md` per release, naming the lesson issue behind each change. Auto-update brings the new version to every developer's next session.
