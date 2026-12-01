# Ledger

One entry per line, each starting with its kind. The scripts read only these kinds; other lines are free notes.

```
red: <row-id> · <test file, repo-relative> · <test title> · <commit> · <ISO date> · <repo name>
green: <row-id> · <test file, repo-relative> · <commit> · <ISO date> · <repo name>
unlocks: <test file, repo-relative> · <repo name> · <reason>
approval: <acceptance-criteria|design-doc> · <who> · <link> · <ISO date>
rule-row: <row-id> · <repo name>
ruling: <what> · <why> · <cost if wrong>
lesson: <what happened> · <rule> · <where the rule belongs>
```

Example lines (delete them when you start):

```
rule-row: FR-BOOK-12 · booking-api
red: FR-BOOK-12 · test/booking.spec.ts · FR-BOOK-12 rejects a booking that overlaps · 4f2a9c1 · 2026-12-01 · booking-api
green: FR-BOOK-12 · test/booking.spec.ts · 8b31d07 · 2026-12-01 · booking-api
```
