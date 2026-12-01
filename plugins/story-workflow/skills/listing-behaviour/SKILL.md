---
name: listing-behaviour
description: 'Read code that has no requirement rows into a behaviour list: each thing a customer or product team would notice, with file, line and a mark (works, looks broken, cannot tell). Use before writing rows from existing code, for a capability topic, a platform-wide rule or a module.'
---

# Listing behaviour from code

The code is the only record of what the product does. Read the code itself. A requirements file in a code repo is never a source. For an upstream service, read only what our code sends it and what comes back. Write a behaviour only from lines you read, never from a function's name or a comment.

Rows come later, from this list, through `writing-requirements`. The list is the evidence they rest on.

## Before you start

You were given the paths to read, a topic and where to save the list. The save path is a file in the work item's working folder, named `behaviour-list-<topic>.md`. A behaviour list is never committed.

If you were given layout properties, keep them as a checklist: each one is read somewhere or marked "read nowhere" at the end.

## Walk

1. Entry points in the paths you were given: each route and guard, each controller method, each component input and layout property, each message to or from the host page, each timer, each storage read. Result: a numbered list of entry points, each with `file:line`.
2. Follow each entry point to what the customer sees, across files and repos. At every branch, early return, `??` or `||` default, `catch`, retry, timer and text key, write what the customer gets on each side.
3. For each layout property: absent, empty, 0 or false, an unknown value, and each pair that combines with another.
4. For each place the behaviour shows: first visit, empty, one, many, loading, each error status, refused. Also Back (two steps, then forward again in a wizard), reload, the link opened cold, a second tab, embedded and standalone, each language, a small screen, time zones and expiry, a service that times out or answers 500, the same click twice, very long text.
5. Siblings. Compare each behaviour with the code that plays the same role elsewhere: another field type, the other repo's copy of a rule. Note every difference.
6. Callers and who notices. Search for a caller of each piece of code; code nothing calls goes on the no-caller list and gets no behaviour line. A behaviour only the code itself would notice stays off the list.
7. Try to break each line. Look for the branch, guard or later override that makes it false, and narrow the line until nothing is left that does.

Take file and line from a numbered read or a search result at the moment you read, never from memory. Search with the editor's search tool or `git grep`; never search an `environments/` folder or an env file.

## Record

One line per behaviour, never one per file or area, grouped by situation (first visit, normal use, wrong input, failure):

| # | Situation | What the customer or product team sees | Evidence `file:line` (function) | Layout property, default | Mark | Signal | Who answers |
| --- | --- | --- | --- | --- | --- | --- | --- |

Example, in an invented room-booking product:

| 14 | A guest picks a room that was booked a minute ago | The form shows "This room is no longer free" and keeps the other answers | `booking/submit.ts:88` (`onConflict`) | none | works | named text key, same rule in the sibling payment step | none |

Mark each line by [decision-guide.md](references/decision-guide.md). Every `looks broken` or `cannot tell` line names its signal and who answers.

A security weakness is never a line, a note in the list or a question. Say it once in your report, in a line starting `Security note for the developer:`, with file and line, and write it nowhere else.

## Done when

- A coverage ledger closes the list: each path you were given, and each file you reached from it, as read in full, read in part (which functions), or not read (why).
- Each layout property you were given is read somewhere (`file:line`) or marked "read nowhere".
- Each line has evidence and a mark, and the no-caller list is at the end.
