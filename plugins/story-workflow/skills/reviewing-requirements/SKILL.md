---
name: reviewing-requirements
description: 'Review requirement rows before they merge: testable, in the right place and level, in the right language, not a duplicate, and tied to the code. Use on a requirements file, a PR that adds or changes rows, a story''s draft rows, or rows an agent drafted. Reports findings and edits nothing.'
---

# Reviewing requirements

`writing-requirements` holds how a row is written. This skill checks the result. You report findings and change no file; the developer decides each fix.

## Before you start

You are given the rows or file in scope, and for rows from existing code the code paths and the saved behaviour list. You are never given the writer's report or notes, and you do not ask for them.

Read the repo profile's `## Requirements` section (the docs repo, `workflow/profiles/<repo>.md`; the brief names it):

| Key | Use |
| --- | --- |
| `index`, `row-files`, `prefixes` | where rows live and which prefix belongs to which file |
| `proof-layers` | the layer names a Proof cell may hold |
| `row-length` | the longest a row may be |
| `bug-ticket-format` | how a ticket is written |
| `repo-rules` | rules for this repo only, including Source formats and, in the library, "core rows never cite a capability and contain no product word; adapter rows cite capabilities" |
| `capability-repo`, `capability-index`, `capability-files` | where capability files live |

The capability glossary is the file the profile's `glossary` key names. If there is none, say so in the report and skip the glossary check.

Run `row_check` on each file first. It covers the mechanical checks: four cells, ID shape and uniqueness, one "shall", FM and `C` openings, vague words and code tokens in capability rows, row length, and security wording. Copy its findings into your report under the checks below, then do the judgment checks that follow.

Rows can be a story's draft rows, which carry labels (`AC-1`, `AC-2`) instead of IDs. The developer runs this review on them before asking the PO for approval. For those rows skip the ID checks and the duplicate check against IDs; the label stands in until the real ID is taken.

## Checks

Run every check on every row in scope. A row can fail several.

### Testable

- One sentence, one "shall", one rule, in an EARS pattern. A `C` limitation row is one such sentence followed by its required parts; those parts are not a second rule.
- The type fits the wording: an `FM` reads "If ..., then ..."; an `I` holds in every state; an `NFR` names a number or a state.
- Nothing vague: "fast", "user-friendly", "correctly", "as expected", "etc." fail. The row names the value, text, count or state a test would assert.
- A tester could write the test from the row alone, without reading the code.

### Right place

- Level by who would notice a change: a customer or product team means a capability row; another piece of our code means an implementation row in that code's repo; only the code itself means no row.
- The file is the one the index gives for that area or module, and the prefix is that file's.
- A platform-wide quality or external rule sits in the capability repo's platform folder, not repeated in each capability.
- The file keeps its summary, one table, Questions list and Retired section, and stays under about 150 rows. A capability that reuses another names it under "Builds on", after "Implemented in".

### Right language for the level

- A capability row holds no repo, module, component, property, route or event name, and uses the words of the glossary, never a word it lists under Avoid.
- An implementation row speaks at its code's interface. If it only restates a capability rule in product words, it should cite that capability row and say what this code does for it.
- An implementation row that serves a capability cites the capability row IDs in Source.
- Rows, summaries and questions follow `writing-plainly`.

### Format

- The ID is `<type>-<PREFIX>-<n>` with a known type (`FR`, `FM`, `I`, `NFR`, `C`), appears once across the repo, and was not reused from a retired row.
- Source uses one of the formats `writing-requirements` lists, or one `repo-rules` adds. An implementation row's `existing behaviour` Source names a file and function that exist; a capability row's Source is `existing behaviour` alone.
- Proof names a layer from `proof-layers`, or `Known bug: <ticket>` in `bug-ticket-format` with a ticket that exists.
- A `C` row says `External.` or `Limitation.`; a limitation says what is supported, what is not, what happens if used, which products depend on the supported part, and has `Lifted by:`.
- A question is a `Q` item in the Questions list with who must answer it, not a row.

### Duplicates

Search the repo for two or three key words of each row, with the search tool or `git grep`. Two rows with the same meaning, in one file or across files, are a finding. So is an implementation row that copies a capability row instead of citing it, and a row that repeats a rule of a capability named under "Builds on".

### Against the code

For rows whose Source is `existing behaviour`, with the code and the saved behaviour list open. Read the code; take no row on trust.

- Each row: find the branch that produces it at a `file:line` you read, and check that nothing upstream overrides it (a guard, a default, a later setter). A row you cannot tie to a line is a finding: "not supported by the code".
- Each line of the behaviour list ends as a row, a `C` row, a `Q` item, or "no row: <why>". A line with none is a finding: "missing row".
- A row that states a `looks broken` or `cannot tell` line as an `FR`, `FM`, `I` or `NFR` without the PO's answer is a finding: "unsorted". Approval would make the bug the expected result.
- Where intent is unclear, the suggested fix is a question, never a guessed row.

## Report

Write the findings to the file you were given (`review-<topic>.md` in the working folder), most serious first: unsorted and not supported by the code, then wrong level or place, then missing rows, then untestable, then language, then duplicates, then format. For each finding: the row ID or list line, the check it fails, one line on why, the evidence as `file:line`, and the fix you suggest.

A security weakness is never a finding in the file. Say it once in your reply, in a line starting `Security note for the developer:`.

If nothing fails, say which rows you checked and that all passed.

## Done when

Every row in scope has been through every check above, and the report names each row that failed with its fix, or states that all passed.
