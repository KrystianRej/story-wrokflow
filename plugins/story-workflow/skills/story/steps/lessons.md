# End of run: lessons

Ends when: every lesson from the run is sorted, the developer has seen each text before it is posted, and what they
approved is posted or saved.

A lesson goes from one developer's run to everyone's plugin in five steps. This file covers the first three; the
maintainer does the last two.

## 1. Collect

Every `lesson:` line in `ledger.md` (written while the run happened, each from an agent's `Lessons:` line or your own),
plus the `Lessons:` lines of the final reports. Format of a line: what happened, the rule that would have prevented it,
and where the rule belongs. `Lessons: none` is a valid report.

## 2. Sort

Show the developer one table: the lesson, and your sorting. Each lesson goes one of three ways:

| Sorting | When | Where it goes |
| --- | --- | --- |
| Drop | a one-off, with no rule that would have helped | nowhere |
| This repo | a trap that holds only in one repo | a row in that repo's profile, `## Lessons for this repo`, through a docs repo PR |
| The method | a fault in a step, a skill, an agent brief, a check or a template | the plugin repo, as a lesson issue |

The developer confirms or changes each sorting.

## 3. Count it on the plugin repo

For each lesson sorted to the method, search the plugin repo's open lesson issues first. `<plugin-repo>` is the `<owner>/<repo>` the team added as its plugin marketplace (see the plugin repo's `docs/install.md`):

```powershell
gh issue list --repo <plugin-repo> --label lesson --state open --search "<three or four key words>"
```

Use the plugin repo named in the plugin's `README.md`. Read the hits.

- The same lesson is already there: add the new evidence as a comment. The comments are its count.

```powershell
gh issue comment <number> --repo <plugin-repo> --body "<work item, step, what happened this time>"
```

- No issue matches: create one from the lesson template (what happened with the work item and step, the proposed rule,
  the file it changes, what it would have saved).

```powershell
gh issue create --repo <plugin-repo> --label lesson --title "<one line>" --body-file <path to the text>
```

Show the developer the exact comment or issue text before you run either command. Post nothing they did not see.
A lesson seen twice, or once with a clear fix, can become a pull request to the plugin repo: offer to draft it, citing
the issue.

## 4. Repo lessons

For a lesson sorted to a repo, add its row to the profile (`Lesson`, `Rule`) on a docs repo branch and open a PR after the
developer has seen the row.

## Done

Tell the developer in two lines what was posted and where, and what was dropped.
