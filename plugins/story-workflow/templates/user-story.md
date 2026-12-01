# <title>

A user story carries its acceptance criteria as requirement rows: `FR` and `FM` rows, `I` when the PO states a rule,
`NFR` or `C` only when the story adds one. Rules that hold for the whole platform are inherited, never restated. Delete
the hints in angle brackets.

## 1. Need and the business's examples

<Who, what, why. The rules and examples the business already knows, in plain words, with no Given, When, Then. Written by
the PO.>

## 2. Design note

<The chosen design and the options dropped; what a layout declares; the repos it touches; any new core feature; each
library component it touches; the effect on existing layouts and on existing capability rows. Written by the tech lead.>

## 3. UX

<The design for each state, linked. Written by UX.>

## 4. Fixed texts

<Only if the platform shows a text itself, the same for every product: the text and its translations. Written by the PO
and UX. Delete the section otherwise.>

## 5. Acceptance criteria

<The rows the story adds or changes, by type, in product language, with Source and Proof. New rows carry the labels `AC-1`,
`AC-2`; the build PR gives them real IDs. A changed row keeps its existing ID. The developer drafts, runs the row review
before approval, and the PO approves. Once approved they are frozen.>

| ID | Type | Requirement | Source | Proof |
| --- | --- | --- | --- | --- |
| AC-1 | FR | <EARS sentence> | <link> | <test layer> |

## 6. Examples (test cases)

<One table. Proves cites the labels, and the build PR renames them. The PO's answers first, then QA's edge cases and the
cases where capabilities that share code meet. Every Then follows from a row; an example no row explains means a row is
missing.>

| Given | When | Then | Proves | From |
| --- | --- | --- | --- | --- |
| <state> | <action> | <result> | AC-1 | <PO, QA> |

## 7. Open questions

<Each with an owner and a recommendation.>

- Q1. <question> Who answers: <role>. Recommended: <answer>.

## 8. Out of scope

<What the PO parked, with a link to the new story.>

## 9. Exploratory charter

<The risks the session after deploy explores. Written by QA.>

## 10. Points

<Estimated by the developers and QAs.>

## 11. Links, added during the build

<The PRs; the capability file; the implementation rows; the synthetic layouts; the docs for product teams.>

## Ready

- Need and design note are written; UX linked the design.
- Every acceptance criterion is a labelled row with at least one Given, When, Then example, reviewed, and approved by the PO.
- Every example's Then follows from a row.
- No question is open, or each open one has an owner and the team agrees it can wait.
- It has points and fits in about two weeks. If not, split it by row, never by repo.

## Done

- The rows are updated in the same PR as the code, in every repo the story touches, and each repo's trace check is green.
- The acceptance criteria are in the capability file word for word, with their real IDs.
- Every example has a passing platform test named after its row.
- A new component or state has its catalogue entries, one per state.
- QA reviewed the platform tests; the docs for product teams say how to configure the capability.
- The PO has seen it working.
