# Plan: <work item title>

Parts: <from state.md>. Written at Build; rewritten when a part is added, with what changed and why at the bottom.

## Tasks

One row per task. A path is owned by one task only. A path in another repo starts with the repo name and a colon.

| # | Repo | Task | Rows it serves | Owns (paths) | Depends on | Agent |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | <repo> | <what it delivers> | <row IDs> | `<path>`, `<path>` | none | test-writer, then implementer |
| 2 | <repo> | <what it delivers> | <row IDs> | `<path>` | 1 | implementer |

## Order across repos

<For a contract change: expand (which repo, which PR), migrate (readers move), contract (old shape removed, later).
Otherwise: "No ordering needed.">

## Changes to this plan

- <date>: <what changed and why>
