# Worked example: room booking

An invented domain, to show what `/story` says and writes. A booking form has three parts: a `booking-time-range` element in the component library, the "Book a room" screen in the host app, and `POST /bookings` in the BFF, which calls an upstream rooms service. Work item numbers, row IDs and names are made up.

The repo profiles in this example say:

| Repo | Row prefix | Test layers | PR title rule |
| --- | --- | --- | --- |
| component library | `FR-TIMERANGE` | unit, component | `[AB#<id>] <description>` |
| host app | `FR-BOOKSCREEN` | component, platform | `[AB#<id>] <description>` |
| BFF | `FR-BOOKINGS` | unit, route | `[AB#<id>] <description>` |

## Example 1: a bug

Work item 4101, type Bug: "The Book button stays enabled when the end time is before the start time."

### Step 1, Understand

`/story 4101` reads the work item and its parent, finds the cause lives in the component library's `booking-time-range`, and writes `state.md`:

```
work-item: 4101 · parent: 4090 · type: Bug
step: understand
hotfix: no
repos: component-library=C:\src\component-library
branches: component-library=none
parts: rows, plan
skipped: acceptance-criteria=bug with a row, design-doc=no contract change, adr=no decision, platform-tests=one repo, review=no risky path
```

It says to the developer: "Row FR-TIMERANGE-7 describes this: the element shall report an invalid range when the end is before the start. Skipping the acceptance criteria, the design doc, the ADR and the review. One repo, one PR." The developer answers "ok".

### Step 2, Requirements

Nothing to draft, because the row exists. The step passes straight through. The work item comment now reads:

```
Workflow state (story-workflow)
Step: build · Parts: rows, review · Skipped: acceptance-criteria: bug with an existing row FR-TIMERANGE-7
Repos and branches: component-library: none yet
Approvals: none needed
Open questions: 0
Next: failing test for FR-TIMERANGE-7
```

### Step 3, Build

The row has a rule, so the test comes first. The `test-writer` agent writes `booking-time-range.component.test.ts` with the title `[FR-TIMERANGE-7] reports an invalid range when the end is before the start`. The test runs and fails for the right reason. The ledger gets:

```
rule-row: FR-TIMERANGE-7 · component-library
red: FR-TIMERANGE-7 · src/lib/booking-time-range/booking-time-range.component.test.ts · [FR-TIMERANGE-7] reports an invalid range when the end is before the start · 3f9a1c2 · 2026-12-02 · component-library
```

The `implementer` agent changes the comparison from `<` to `<=` where the range is validated, and the test passes:

```
green: FR-TIMERANGE-7 · src/lib/booking-time-range/booking-time-range.component.test.ts · 8be04d7 · 2026-12-02 · component-library
```

The step check passes: the rule row has its red, no locked test changed, and the repo's trace check is green.

### Step 4, Prove

The profile lists `test-component` as the touched layer. `test-runner` runs it and reports one passing file. No row changed and no flagged path was touched, so no reviewer runs.

### Step 5, Ship

The row text still matches. `/story` opens one PR in the component library, titled `[AB#4101] Reject a booking range that ends before it starts`, using the repo's PR template. The body names `FR-TIMERANGE-7` with its red commit `3f9a1c2` and green commit `8be04d7`. The work item comment is updated with the PR link, and the run ends:

```
Lessons: none
```

## Example 2: a user story across three repos

Work item 4102, type User Story: "As a host, I can book the same room every week for up to ten weeks."

### Step 1, Understand

`/story 4102` finds all three repos. Booking several dates changes the `POST /bookings` request, so it is a contract change across the chain. It says: "Touches the component library, the host app and the BFF. Contract change: design doc needed, and an ADR for how repeats are sent (one request with a repeat count, or one request per week). Platform tests apply. Review applies." The developer confirms.

```
work-item: 4102 · parent: 4090 · type: User Story
step: understand
hotfix: no
repos: component-library=C:\src\component-library, host-app=C:\src\host-app, bff=C:\src\bff
parts: acceptance-criteria, design-doc, adr, rows, plan, platform-tests, review
skipped: none
```

### Step 2, Requirements

`/story` drafts the acceptance criteria as rows labelled `AC-1` to `AC-3`, runs the row review, and posts them to the work item on the developer's OK:

```
| AC-1 | When the user chooses "weekly", the element shall offer a number of weeks from 2 to 10. | story 4102 | component · gap |
| AC-2 | When the user submits a weekly booking, the BFF shall create one booking per week and return all of them. | story 4102 | route · gap |
| AC-3 | If one week is already booked, then the BFF shall create none and name the first clashing date. | story 4102 | route · gap |
```

It also drafts a design doc and an ADR in the docs repo and opens the docs repo PR. One question is open, and `questions.md` holds it with a recommendation:

```
Q: Is a clash on one week a refusal of the whole series, or are free weeks still booked? Recommendation: refuse the whole series (AC-3 as drafted). Answers: product owner.
```

The step ends when the approvals are recorded. The ledger gets:

```
approval: acceptance-criteria · Dana (product owner) · https://tracker.example/4102#comment-31 · 2026-12-03
approval: design-doc · Ravi (tech lead) · https://docs-repo.example/pull/58#review-9 · 2026-12-03
```

`state.md` now has `approved-ac: approved-ac.md`, and the acceptance criteria are frozen.

### Step 3, Build

Build first copies the approved rows into each repo's capability file with the next free IDs and renames the labels in the work item's examples table:

| Label | Real ID | Repo |
| --- | --- | --- |
| AC-1 | FR-TIMERANGE-12 | component library |
| AC-2 | FR-BOOKINGS-9 | BFF |
| AC-3 | FR-BOOKINGS-10 | BFF |

The plan has three parts, so three `implementer` agents run in parallel, one per repo, each owning only its repo's paths. The contract goes first (expand, migrate, contract): the BFF accepts the old single-date request and the new repeat request side by side, so the host app in production keeps working while the work lands.

For each rule row the `test-writer` agent writes the test and records its red before the code:

```
rule-row: FR-BOOKINGS-10 · bff
red: FR-BOOKINGS-10 · test/bookings.e2e-spec.ts · [FR-BOOKINGS-10] refuses the whole series and names the first clashing date · c41d7e0 · 2026-12-04 · bff
green: FR-BOOKINGS-10 · test/bookings.e2e-spec.ts · 0a77be3 · 2026-12-04 · bff
```

While writing the green code the developer tightens one assertion in a locked test, because the date format in the message was wrong. The step check refuses it until the ledger carries a reason:

```
unlocks: test/bookings.e2e-spec.ts · bff · the expected clash date was written in the wrong format in the red test
```

The build check compares `approved-ac.md` with the capability files word for word, finds them equal, and each repo's trace check is green.

### Step 4, Prove

Because rows changed and the BFF contract (a flagged path) was touched, one `reviewer` agent reads the diff against the rows. It returns one finding: `FR-BOOKINGS-9` has no test for a repeat count of 1. The fix round starts with a failing test, recorded as a new red, then the fix and its green:

```
red: FR-BOOKINGS-9 · test/bookings.e2e-spec.ts · [FR-BOOKINGS-9] rejects a repeat count below 2 · d92f510 · 2026-12-05 · bff
green: FR-BOOKINGS-9 · test/bookings.e2e-spec.ts · 5c1e8a4 · 2026-12-05 · bff
```

The platform tests run across the chain with the upstream stub standing in for the rooms service. Everything is green.

### Step 5, Ship

The Ship check confirms the capability rows still match the approved text. Three product PRs open, each titled `[AB#4102] Book a room every week for up to ten weeks` with the row IDs and their red and green runs in the body, and the docs repo PR gains the feature doc, which links to the rows and never restates them. The work item comment is rewritten:

```
Workflow state (story-workflow)
Step: ship · Parts: acceptance-criteria, design-doc, rows, plan, platform-tests, review · Skipped: none
Repos and branches: component-library: feat/4102-weekly, host-app: feat/4102-weekly, bff: feat/4102-weekly
Approvals: acceptance criteria: Dana, comment 31 · design doc: Ravi, docs PR 58
Open questions: 0
PRs: component library #212, host app #377, BFF #145, docs repo #58
Next: merge, in this order: BFF, component library, host app
```

The run ends with the lessons, sorted by the developer:

```
Lessons: the red test for a series clash used a date format the row did not fix · a row that names a date shall name its format · writing-requirements
Lessons: none from the implementers
```

The first lesson goes to the plugin repo as an issue from the lesson template, because a fault in the method (a skill) is the plugin's. A trap that holds in one repo only would have become a row under "Lessons for this repo" in that profile.
