---
name: settling-decisions
description: 'Interview the developer round by round until no decision is open. Use when the step file says to settle decisions, when acceptance criteria or a design doc have open choices, or when the developer asks to be grilled on a plan.'
---
source: mattpocock/skills@d1478fcb140db0b93c0c8df17bcfd311844749d0 skills/productivity/grilling/SKILL.md
Adapted from Matt Pocock's skills, MIT licence (see [THIRD-PARTY-NOTICES.md](../../THIRD-PARTY-NOTICES.md)).

# Settling decisions

Interview the developer until you reach a shared understanding. Map the open choices as a design tree: every decision branches into the decisions that hang off it.

## What goes in the tree

The tree holds the open decisions behind the acceptance criteria and, for a big story, behind the design doc. Read the step file first; it names the work item, the profile and the repos to start from.

Three kinds of question never go to the developer in a round:

- A fact. Find it in the work item, the profile, the docs repo or the code. When a fact needs a long search, hand it to the `researcher` agent with the numbered questions and carry on with the questions that do not depend on it.
- A decision only the product owner or the tech lead can make. Write it to `questions.md` in the working folder with your recommendation and who answers, and keep it out of the chat. Its branch stays open until the answer arrives, so name it in your last message.
- A choice the approved docs already settle (an ADR, a capability row). Quote the source and move on.

Everything else is the developer's to decide.

## Rounds

The frontier is every decision whose prerequisites are settled: the questions you can ask now without guessing at answers you have not heard. Ask the whole frontier in one round. Number each question and give your recommended answer. Then wait for the answers before the next round.

Format a round like this:

```
Q1 - <question title>: <question body, possibly several paragraphs, including multiple choices>

Recommended: <your recommended answer>

---

Q2 - <question title>: <question body>

Recommended: <your recommended answer>
```

Word each question so "yes" accepts your recommendation.

A question whose answer depends on another question still open in this round belongs to a later round. After each round, recompute the frontier: settled decisions push it outward and unblock the questions that hung on them.

## Where the answers go

Append each settled decision to `ledger.md` in the working folder as a `ruling:` line (what, why, cost if wrong). A decision that changes a requirement also goes to `changes.md`. The chat alone is never the record.

## Done when

The session ends when the frontier is empty: every branch of the tree is visited, each one settled, written down, or waiting in `questions.md`, and nothing is silently assumed. Read the settled list back to the developer in one message and ask for confirmation. Act on the decisions after the confirmation, and stop when the step file's own exit condition holds.
