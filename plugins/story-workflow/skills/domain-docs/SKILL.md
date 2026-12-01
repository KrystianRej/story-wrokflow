---
name: domain-docs
description: 'Write and sharpen the glossary, ADRs, design docs and feature docs in the docs repo. Use when the step file says to record a decision, a term or a design, when a term in the story is fuzzy or conflicts with the glossary, or when a story needs a design doc.'
---
source: mattpocock/skills@d1478fcb140db0b93c0c8df17bcfd311844749d0 skills/engineering/domain-modeling/SKILL.md
source: mattpocock/skills@d1478fcb140db0b93c0c8df17bcfd311844749d0 skills/engineering/domain-modeling/ADR-FORMAT.md
source: mattpocock/skills@d1478fcb140db0b93c0c8df17bcfd311844749d0 skills/engineering/domain-modeling/GLOSSARY-FORMAT.md
Adapted from Matt Pocock's skills, MIT licence (see [THIRD-PARTY-NOTICES.md](../../THIRD-PARTY-NOTICES.md)).

# Domain docs

Build and sharpen the domain model while the story is designed: challenge terms, invent edge-case scenarios, and write the glossary and the decisions down the moment they settle. Merely reading the glossary for vocabulary is not this skill; use it when you change the model.

## Find the docs repo's format first

All of these documents live in the docs repo, never in the product repo. Before writing any of them:

1. Read `docsRepoPath` from `~/.story-workflow/config.json`. Where the repo profile has `glossary` and `decisions` keys, those paths win over any layout you find.
2. Look in `<docsRepoPath>/.github/skills/` for a writing skill of the docs repo. When one exists, load it and follow its formats, folders, numbering and file names for every document below. The templates in this skill's `references/` are then unused.
3. When none exists, read two existing documents of the kind you are about to write and match them. When the folder holds none either, use the template in `references/`.

The docs repo has three kinds of document, and each has one job:

| Kind | Holds | Template when no docs-repo skill exists |
| --- | --- | --- |
| Feature doc | what a feature is for and which capability rows describe it | `references/feature-doc.md` |
| Decision (ADR) | one decision and why | `references/adr.md` |
| Design doc | how a big story will be built | `references/design-doc.md` |

Plus the glossary (`references/glossary.md`).

Done when: you can name the folder and the format each document you will write follows, and which of the three sources above gave it.

## During the session

Challenge against the glossary. When the developer uses a term that conflicts with the glossary, say so at once: "The glossary defines 'cancellation' as X, but you seem to mean Y. Which is it?"

Sharpen fuzzy language. When a term is vague or overloaded, propose one precise term: "You say 'account': do you mean the Customer or the User? They are different things."

Discuss concrete scenarios. When relationships between concepts come up, stress-test them with specific cases that probe the edges and force precision about where one concept ends.

Cross-reference with code. When the developer says how something works, check the code. When it disagrees, surface it: "The code cancels whole Orders, but you just said partial cancellation is possible. Which is right?"

Update the glossary as terms settle, in the story's docs-repo branch, so it ships with the story's one docs PR. Capture each term as it is resolved. The glossary holds terms and nothing else: no implementation details, no rules (a rule lives in one capability row, and a glossary entry never restates it), no scratch notes.

## Is it worth an ADR

Offer an ADR only when all three hold:

1. Hard to reverse: changing your mind later costs something real.
2. Surprising without context: a future reader will wonder why it was done this way.
3. The result of a real trade-off: there were genuine alternatives and you picked one for specific reasons.

When one is missing, skip the ADR. An easy decision is simply reversed, an unsurprising one raises no question, and one without alternatives records only "we did the obvious thing".

What qualifies: the shape of the architecture, how the three repos talk to each other, a technology with lock-in, a boundary or scope decision (the explicit no is as useful as the yes), a deliberate deviation from the obvious path, a constraint the code does not show, and a rejected alternative whose rejection is not obvious.

Before writing an ADR, search the docs repo's existing ADRs for the same decision. When one exists, link to it and do not write a second.

## Feature docs

A feature doc explains what a feature is for and links the capability rows that state its behaviour. It never restates a rule: a rule lives in its row, and the doc names the row's ID.

## Design docs

Write a design doc only for a big story: one that adds a capability, changes a contract between the repos, or touches all three repos. Any other story gets no design doc, and its decisions go to the ledger and, when they pass the ADR test, to an ADR. When the developer asks for a design doc on a small story, say why it is not needed and ask once.

A design doc needs approval before Build; record it as an `approval: design-doc` line in the ledger once it is given. For the module and seam part of the design, load `designing-modules`.

## Done when

Every term settled in the session is in the glossary or waiting in `questions.md`, each decision that passes the ADR test has its ADR, a big story has its design doc, and each file you wrote follows the format found in the first section. List the files in your report.
