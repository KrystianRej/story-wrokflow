---
name: maintaining-dependencies
description: 'Review and fix code-scanning, Dependabot and secret-scanning alerts, npm audit findings and open Dependabot pull requests, check outdated npm packages, and plan dependency upgrades in any of the three repos. Use when asked about security alerts, vulnerable dependencies, npm audit, npm outdated, overrides, Dependabot pull requests or dependency upgrade planning.'
---

# Maintaining dependencies and security alerts

Triage and fix dependency alerts in a Node repo. The steps are the same in the component library, the host app and the
BFF. What differs per repo is read from its profile: the commands in `## Commands`, the rules in
`## Requirements` (`repo-rules`), the pull request and commit rules in `## PRs and commits`, and the entries in
`## Lessons for this repo`. Read those first. When a repo's own skills describe its package families or its
registry, read them too.

## 1. Gather (read only)

- Alerts: `gh api "repos/<owner>/<repo>/code-scanning/alerts?state=open&per_page=100"` (the scanner's name is in
  `tool.name`), `.../dependabot/alerts?state=open` and `.../secret-scanning/alerts`.
- Dependabot pull requests: `gh pr list --author "app/dependabot"`. List all open pull requests too, to spot overlap with
  the files you will edit (`package.json`, `package-lock.json`). Read `.github/dependabot.yml`.
- `npm audit`, `npm audit --omit=dev`, `npm outdated`. A finding in a dev dependency (build, test or lint tooling)
  affects only build and CI, and the report says so.
- Record the baseline before any change by running the profile's `install`, `lint`, `typecheck`, `test-unit`,
  `test-component` and `build` commands that exist. Failures present before your changes are not yours. Keep the
  counts.

Done when you hold the alert list, the Dependabot list, the audit output and a baseline with counts.

## 2. Fix, in this order

1. Alert path is `node_modules/<tool>/node_modules/...`: search the repo (source, scripts, project files, workflows,
   build and lint configs, the Dockerfile if any) for the root package. If nothing uses it, remove it. Do not just
   bump it.
2. In-range updates: `npm update --save`. Plain `npm update` only changes the lockfile, so `package.json` keeps the old
   minimum. Check `git diff package.json` and that every package behind an alert has its minimum raised.
3. Exact-pinned families: packages that ship as a family (a framework and its plugins, a state library and its
   tooling, a test runner and its helpers) stay on one version per family. For a patch bump, change every member
   together, then run `npm install`. Never bump one member alone.
4. A pinned transitive dependency with a patched version: add it to the existing `overrides` block in the root
   `package.json`. Merge into the block, never add a second `overrides` key, and use the nested form to scope an
   override to one parent. Confirm `npm ls <pkg>` shows `overridden`. If the lockfile still holds the old version,
   delete that lock entry and run `npm install`. Remove existing overrides whose parent now ships the patched version.
5. No patched release, or only a major bump: do not use `npm audit fix --force`. Report it with a question.
6. A build-only tool in `dependencies`: move it to `devDependencies` only after checking the build and test scripts,
   the workflows, the project targets and the Dockerfile. A library that ships a built bundle needs its bundling
   config checked first, to see which packages are bundled and which stay external.
7. A fix blocked by a peer-dependency conflict (a plugin capping a parent's major version): never use `--force` or
   `--legacy-peer-deps`. Ask the developer before replacing or migrating tooling, and do any approved migration in its
   own commit.
8. Private-registry packages: check `npm view <pkg> versions` and peer ranges. A package shared between repos is
   bumped only after asking. An install may need a registry token. Set it the way the repo's docs say, and never print
   it or write it into a file.

Done when each alert is fixed, or listed as not fixable with the reason, or listed as needing a decision.

## 3. Outdated packages

Split `npm outdated` by what `Latest` is:

- Patch or minor inside the declared range: apply it (steps 2.2 and 2.3).
- Major, or outside the range: do not apply it. Suggest it in a table with these columns: package, current to latest,
  why upgrade (security, end of support, required by another upgrade), effort, blockers, recommendation.

Estimate effort from evidence: read the changelog or migration guide, count usages with a search, check peer
requirements (`npm view <pkg>@<version> peerDependencies`) and whether the package must move with others.

| Effort | Meaning |
| --- | --- |
| S | Few usages, no breaking change that touches our code; tests and build are enough |
| M | Breaking changes in code we use, or a config format change; code edits plus test updates |
| L | Framework-wide or must move with several packages; needs its own pull request and a migration plan |

Group packages that must move together into one row. A major upgrade of a framework or its build tool is always L and
goes through the tool's own migrate command.

## 4. Workflow permission alerts

Read each called workflow at its pinned tag and copy its complete top-level `permissions:` block, every key. A caller
must grant at least what the callee declares, so mirror that set exactly in the caller. If the callee declares
`permissions: write-all`, leave the caller alone, because an explicit `write-all` only silences the alert. Report each
such alert by title and file path, and give the developer this text for the dismissal comment (reason "Won't fix"):
"Won't fix: this workflow only calls a `<org>/<repo>` reusable workflow that declares `permissions: write-all`, so this
caller can't grant less. The fix belongs in that repo." Dismiss only after the developer agrees. If the API answers
"Delegated alert dismissal is enabled", send the request again with `-F create_request=true` (the alert stays `open`
until a reviewer approves), check `gh api repos/<owner>/<repo>/dismissal-requests/code-scanning`, and tell the
developer the requests are pending approval.

## 5. Existing Dependabot pull requests

After your fix pull request exists, close each Dependabot pull request it supersedes, and each one that needs a major
upgrade you deferred. Comment on the closed pull request with the replacement's number or the reason. Never close
other people's pull requests. Tell the developer about overlaps.

## 6. Verify before claiming success

Run `npm ci`, then the same profile commands as the baseline, then `npm audit` with and without `--omit=dev`. Compare
with the baseline and quote the counts. Run the end-to-end lane only when the app runtime or its browser tooling
changed. Done when every command that passed in the baseline passes now and no audit finding is newly introduced.

## 7. Commit and pull request

- Follow the profile's `## PRs and commits`. When `commit-hook-writes-ab` is `yes`, the commit hook adds the work item
  reference, so write a single-line message with no trailer. Never skip the hook.
- Give the pull request a title that follows `pr-title-rule`; ask for the work item number if you lack it. Write the
  body to a file and use `gh pr create --body-file`, because apostrophes break inline bodies. Use the profile's
  `pr-template`.
- One commit per concern: dependency fixes, tooling migrations, workflow changes. Commit `package-lock.json` with
  `package.json`. Change the lockfile only through npm, except for deleting a stale entry before `npm install`.

## Report

Refer to alerts the way the Security tab shows them: tool, rule title or advisory and package, and file path. Give the
API alert number only as a link (`.../security/code-scanning/<number>`), never as the identifier. Include a table of
alerts: fixed, not fixable and why, needs a decision. Mark whether each alert affects shipped runtime code or only dev
tooling. Add the upgrade table from section 3. End with questions for the developer.

## Mistakes to avoid

| Mistake | Instead |
| --- | --- |
| Bumped a vulnerable package without checking it is used | Search first; remove it if unused |
| Called a pinned transitive dependency "needs a major bump" | Try `overrides` |
| Bumped one member of a package family alone | Move the whole family to the same version |
| Ran `npm audit fix --force` or `--legacy-peer-deps` | Report and ask |
| Added `write-all` to silence a code-scanning alert | Leave it and report |
| Skipped the commit hook | Write a single-line message |
| Verified only one package of a repo that ships several | Build and test each shipped package |
| Left remaining findings without asking | List each with a question |
| Skipped major versions without telling the developer | Suggest each with target version and effort |
