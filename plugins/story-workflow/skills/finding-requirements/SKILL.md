---
name: finding-requirements
description: 'Find the requirement rows behind a topic, area, capability or row ID, with their tests and code, and write an uncommitted view with a short briefing. Use before changing or testing behaviour, or to answer which rows cover something and which tests prove a row.'
---

# Finding requirements

This skill reads rows. To read code that has no rows yet, use `listing-behaviour`.

## Before you start

Read the repo profile's `## Requirements` section (the docs repo, `workflow/profiles/<repo>.md`; the brief names it). Values used here:

| Key | Use |
| --- | --- |
| `index` | this repo's requirements index |
| `capability-repo`, `capability-index`, `capability-files` | where capability files live, their index (its "Implemented in" column says which capabilities a code prefix serves; its Prefix column is each capability's row-ID prefix) and their glob |
| `test-globs` | this repo's test files |
| `test-title-rule` | how a test title names a row, such as `[FR-BOOK-12]` in a `describe` or `it` title |

The other repos of the work item are listed in `state.md` (`repos:`, read it through the `state_read` tool). Each has its own profile in the docs repo with its own `index`. A link into another repo can be followed only when that repo is open beside this one in the workspace; otherwise list the links you could not follow.

The view goes in the work item's working folder as `view-<topic>.md`. It is never committed.

## Steps

1. Pin the question. Write down what you were given: a row ID, a capability, an area or module, or a topic in plain words. A row ID or a capability is an exact start; a topic needs step 2 to turn into one.
2. Start from the indexes, never from every file. Read `index` and, for a capability or a product word, `capability-index`. Pick the files whose one-line description fits, then read only their 5 to 10 line summaries to confirm. Never load every requirements file.
3. Search by ID and keyword. Use the editor's search tool or `git grep` on the chosen files for the ID or for two or three words of the topic, including the words the code uses. IDs are on one line each, so a match is a whole row.
4. Follow the links both ways, and stop when a pass adds no new row:
   - up: an implementation row's Source names the capability rows it serves; open those in the capability file;
   - down: a capability file's "Implemented in" names the implementation prefixes in each repo; search each repo for rows of those prefixes that cite the capability;
   - across: a capability file's "Builds on" names the capabilities it reuses; open their files too, and search the capability index for files whose "Builds on" names this capability;
   - to tests: search the test files (`test-globs`) for each row ID in titles, as `test-title-rule` writes it;
   - to code: an `existing behaviour` Source names the file and function; a capability row reaches code only through its implementation rows.
5. Write the view:
   - a briefing of 5 to 10 lines on top: what the topic covers, how many rows at each level, open `Q` items, `Known bug` rows and their tickets, `C` limitations, and any row with no test;
   - then the rows, grouped by level (capability, then implementation) and, inside each level, by repo and file. Each row keeps its full line and gets two short lists under it: the tests that name it (file and title) and the code files behind it.
6. Answer from the view. Give the briefing and the path of the view. Quote rows by ID; do not restate them in other words.

## Done when

- Every row you report was reached from an index and confirmed by its full line, and every link you followed is either in the view or listed as not followed, with the reason.
- The view exists in the working folder and nothing in it is staged in git.
