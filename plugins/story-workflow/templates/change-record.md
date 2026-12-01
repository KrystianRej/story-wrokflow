source: mattpocock/skills@d1478fcb140db0b93c0c8df17bcfd311844749d0 skills/engineering/pr/SKILL.md
Adapted from Matt Pocock's skills, MIT licence (see [THIRD-PARTY-NOTICES.md](../THIRD-PARTY-NOTICES.md)).

# <date> <short name>: change record

About 20 lines, finished at Ship, and put into the PR body of each repo (the whole body when the repo has no PR
template). Delete these lines and every hint in angle brackets when you fill it.

Why: <the problem, in two lines>.
What: <rows added, reworded or removed (IDs); ADRs and docs; the parts of the code>.
Tested: <each layer run and its result; the red and green commit for each rule row; what was skipped and why>.
Reviewed: <one review round: n findings, all fixed; or "none owed: no rows changed and no flagged path was touched">.
Rulings: <one line each, or none>.

## Risk

One-way or two-way door: <two-way: this can be rolled back by reverting the PR; or one-way: a migration, a deleted route or a published contract cannot be undone, and why>.
Blast radius: <who and what a failure reaches: consumers of the contract, other screens, other repos, data already written>.

## Way back

<Revert the PR until <date or event>; what is lost; or the steps by hand. For a contract change in three steps: which step is
safe to roll back alone.>

Approved: by the merge of <PR link>.
