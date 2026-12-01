---
name: writing-requirements
description: 'Write or change a requirement row: choose its level, type, file and ID, word it in EARS, fill Source and Proof. Use when turning a behaviour found in code, an acceptance criterion or an answered question into a row, sorting a finding (C limitation, known bug, Q), or retiring a row.'
---

# Writing requirements

A row is one line of a table: `ID | Requirement | Source | Proof`. This skill says how to write one. `reviewing-requirements` checks the result. Types, EARS patterns and worked lines are in [row-format.md](references/row-format.md).

## Before you start

Read the repo profile's `## Requirements` section (the docs repo, `workflow/profiles/<repo>.md`; the brief names it). Every value below comes from it:

| Key | Use |
| --- | --- |
| `index` | the repo's requirements index: the list of row files with prefixes |
| `row-files` | where this repo's implementation row files live and how they are named |
| `prefixes` | the row-ID prefixes this repo may use |
| `proof-layers` | the layer names a Proof cell may hold |
| `row-length` | the longest a row may be, if any |
| `bug-ticket-format` | how a ticket is written in a row |
| `repo-rules` | rules that hold only in this repo, such as extra Source formats |
| `capability-repo` | the repo that holds capability files, or `this repo` |
| `capability-index` | the capability index path in that repo; its Prefix column gives each capability's prefix |
| `capability-files` | the glob of capability files in that repo |

When `capability-repo` names another repo, that repo must be open beside this one in the workspace. If it is not, stop and say so.

## Steps

1. Read the index, then one file. Open `index` (and `capability-index` for a capability row) and pick the file whose summary covers the behaviour. Read that file's summary and rows. Never load every requirements file. Result: the file name and its prefix.
2. Choose the level by who would notice if the behaviour changed:
   - a customer or a product team: a capability row, in the capability's file under `capability-files`, in product language with no repo, module, component, route or property name;
   - another piece of our code (the host app calling the BFF, the BFF calling the upstream service, the host app using the library's adapter, any app using a core component): an implementation row in this repo, at the interface of the code;
   - only the code itself: no row. A unit test covers it.

   Decide by who notices, never by the story type or by which repo holds most of the code. A capability that builds on another keeps each rule in the capability whose behaviour it describes: a rule that would still hold without the new capability stays in the reused one, a difference the layout controls goes in the reused capability's "Used by", and new behaviour of the reused capability is a row there with a "Where..." clause. Name the reused capability under "Builds on". Where `repo-rules` says core rows stay generic, a core row never cites a capability.
3. Sort the finding. Rows from existing code come only from the saved behaviour list, never from a requirements file in a code repo. Take each line's mark and signal from the list:

   | What you find | What you write |
   | --- | --- |
   | It works and looks intended (`works`) | an `FR`, `FM`, `I` or `NFR` row |
   | It does not work, and no live product uses that variant | a `C` row of the limitation kind |
   | It does not work, and a live product uses it | a bug ticket, plus a row describing the intended behaviour with `Known bug: <ticket>` in Proof |
   | You cannot tell | a `Q` item in the file's Questions list: `Q<n>. <question> (PO \| tech lead). Found in: <file:line>. Recommended: <answer>.` |

   - A line you cannot tie to code, or whose intent nobody can confirm, becomes a question, never a row. Whatever the code does not settle is a `Q` with a recommended answer.
   - A `looks broken` line becomes a `Q` for QA on live use, and gets a `Known bug` row only once a real ticket exists. If the intended behaviour is not clear from a sibling path or the product's own text, add a `Q` for the PO as well.
   - A line on the no-caller list gets no row until the tech lead answers.
   - Ask every `Q` of a topic in one numbered list, each with your recommended answer. Look up what the code can show; ask only what a person decides.
   - Before turning a PO answer into a row, check it against the code. If they disagree, say so to the PO. When the PO says the code is wrong, sort it as `looks broken`: with a live product the row states what the PO wants, Source `PO, <date>`, Proof `Known bug: <ticket>`; without one, a `C` limitation. When the PO wants something the code never tried to do, the row states today's behaviour and the wish becomes a user story.
   - A bug ticket gives Given, When, Then with the exact symptom and the evidence line.
   - A security weakness is never a row or a `Q`: tell the developer in your report, who tells the tech lead.

   Never change production code while writing rows.
4. Choose the type: `FR` (what the system does), `FM` (what happens when something goes wrong, "If ..., then ..."), `I` (what holds in every state), `NFR` (how well, with a number or a named state), `C` (a limit, External or Limitation). To pick: write the rule as it would be tested. If it says what happens, it is `FR`; if it starts with something going wrong, `FM`; if it must always be true, `I`; if it is about how well, `NFR`; if it is about a limit, `C`; if nobody can answer yet, a `Q`. A story's acceptance criteria are `FR` and `FM`, `I` when the PO states a rule, and `NFR` or `C` only when the story adds a new one.
5. Write the sentence in EARS: one "shall", one rule, one of the six patterns in [row-format.md](references/row-format.md). Name the value, the text, the count or the state. If you cannot give an example's Then from the code, the line is a `Q`.
6. Write a `C` row with its kind first, `External.` or `Limitation.`, as in [row-format.md](references/row-format.md).
7. Give it an ID: `<type>-<PREFIX>-<n>`, with the file's prefix. The number is the next free one for that type and prefix: search every row file for `<type>-<PREFIX>-`, retired rows included, and take the highest number plus one. Never renumber or reuse an ID. Platform-wide `NFR` and `C` rows follow the shapes in [row-format.md](references/row-format.md). In a story's draft, a new row gets a label (`AC-1`, `AC-2`) and no real ID; the real ID is taken when the approved row is copied into the capability file. A changed existing row keeps its real ID.
8. Fill Source and Proof. Source says where the rule comes from: `existing behaviour` alone for a capability row (the evidence is in the behaviour list), `existing behaviour: <file>: <function>` for an implementation row, a capability row ID, `story <work-item-id>`, `PO, <date>`, `tech lead, <date>`, or an ADR; `repo-rules` may add formats. An implementation row that serves a capability cites the capability row IDs. Proof names a layer from `proof-layers`, or `Known bug: <ticket>` in `bug-ticket-format`.
9. Place the row as one line in the file's single table, every type together. If the file passes about 150 rows, propose a split to the developer instead of adding more. Keep the row under `row-length` when the profile gives one.
10. Run `row_check` on the file, using the profile's path. Fix every finding it reports on your rows, except ID findings on `AC-n` labels.

## Changing and retiring rows

- A changed rule keeps its ID with the new wording; git keeps the history. A row of an approved capability goes back to the PO first.
- A rule that no longer holds moves to the file's Retired section with the story or decision that retired it. Its ID stays taken.
- An answered `Q` becomes a row of one of the other types and leaves the Questions list.

## Done when

- The row is in the file the index points to, its ID appears exactly once across the repo, and its sentence has one "shall".
- `row_check` reports nothing on it, and `reviewing-requirements` finds nothing on it.
- You listed for the developer every row you wrote, with each `C`, `Known bug` and `Q` called out, because the developer approves each one.
