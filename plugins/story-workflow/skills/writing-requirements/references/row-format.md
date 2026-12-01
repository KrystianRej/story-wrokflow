# Row format

All lines below use an invented room-booking product.

## Types

| Type | ID | Holds | Example |
| --- | --- | --- | --- |
| `FR` | `FR-<PREFIX>-n` | what the system does | FR-BOOK-1: When a guest picks a free room, the form shall show the room's price per night. |
| `FM` | `FM-<PREFIX>-n` | what happens when something goes wrong, worded "If ..., then ..." | FM-BOOK-1: If the chosen room was booked by someone else, then the form shall show "This room is no longer free" and keep the guest's other answers. |
| `I` | `I-<PREFIX>-n` | what holds whatever happens | I-BOOK-1: The platform shall send a confirmed booking's total to the payment step unchanged. |
| `NFR` | `NFR-<FAMILY>-n` platform-wide, `NFR-<FAMILY>-<PREFIX>-n` in a file of its own | how well: accessibility, speed, security, languages | NFR-UX-1: Every field shall meet WCAG 2.2 AA. |
| `C` | `C-n` platform-wide, `C-<PREFIX>-n` in a file of its own | a limit, of one of two kinds | below |

`NFR` and external `C` rows are mostly platform-wide, in the capability repo's platform folder. Every capability inherits them without restating them. A capability file holds one only when the rule is specific to it.

## EARS patterns

| Pattern | Form | Example |
| --- | --- | --- |
| Always | The *system* shall *response*. | The form shall show every field's label. |
| Event | When *trigger*, the *system* shall *response*. | When a guest picks a free room, the form shall show the room's price per night. |
| State | While *state*, the *system* shall *response*. | While a room is on hold, the form shall show the time left. |
| Unwanted | If *unwanted event*, then the *system* shall *response*. | If the hold expires, then the form shall return the guest to the room list. |
| Optional | Where *feature is present*, the *system* shall *response*. | Where a room has a deposit, the form shall show the deposit under the price. |
| Complex | While *state*, when *trigger*, the *system* shall *response*. | While a room is on hold, when the guest changes the dates, the platform shall release the hold. |

One sentence, one "shall", one rule. No vague words such as "fast" or "user-friendly": name the number or the state.

## The two kinds of `C`

A `C` row says its kind first.

- External: a limit imposed from outside. Source cites the rule's own text: the standard's clause, or the contract's file and field.
  `C-1 | External. Layouts shall follow the upstream service's OpenAPI file. | upstream API contract | BFF unit`
- Limitation: a variant we know does not work and that no live product uses. The row says what is supported, what is not, what happens if the unsupported variant is used, which products depend on the supported part, and `Lifted by:`, left empty until a story lifts the limit. Its test proves only the supported part.
  `C-BOOK-1 | Limitation. The platform shall support a deposit on fixed-price rooms; a deposit on a per-hour room is ignored and the room is booked without one. Supported part used by: products A, B. Lifted by: | existing behaviour | platform`

## Questions

`Q` items are not rows. Each file has a Questions list: what nobody can answer from the code or the story, each with who must answer it.

`Q<n>. <question> (PO | tech lead). Found in: <file:line>. Recommended: <answer>.`

`Q3. What happens to a deposit when the guest changes the dates after paying? (PO). Found in: booking/dates.ts:41. Recommended: the deposit moves to the new dates.`

A withdrawn question keeps its number: `<n>. Withdrawn: asked in <capability title> Q<m>`.

## Examples

A row states the rule once. Its examples show it with real values, as Given, When, Then. An example shows a rule and never adds one: every example's Then follows from a row. If nobody can work a Then out from the rows, a row is missing, and it is written first.

```
FR-BOOK-2  Where a room has a deposit, the form shall show the deposit under the price.
  Given "Garden room" costs 80 per night with a deposit of 20
  When the guest opens the room
  Then the price shows "80 per night"
  And "Deposit 20" shows under the price
```

## Where rows live

A capability file has a 5 to 10 line summary, one table of rows, "Implemented in" (the implementation prefixes, per repo, whose rows cite this capability), "Used by", "Questions", "Retired", and "Builds on" only when it reuses another capability. Retired rows stay in the Retired section and their IDs stay taken.
