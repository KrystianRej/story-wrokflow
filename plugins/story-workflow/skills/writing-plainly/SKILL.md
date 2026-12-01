---
name: writing-plainly
description: 'Plain prose for every text a person reads: docs, pull request text, work item comments, requirement rows and the messages you send. Lists the strongest patterns that make text read as machine-written, each with a before and an after. Use before you write or edit any such text, and again when you review it.'
---

# Writing plainly

Text written without a particular reader tends to take the choice that fits everyone: a contrast that adds weight, a
closing line that repeats the point, three examples where one would do. Readers notice, and they trust the text less.
Write for the one person who will read it, say what is true, and stop.

The patterns come from the Wikipedia page [Signs of AI writing](https://en.wikipedia.org/wiki/Wikipedia:Signs_of_AI_writing).
The examples below are written for this plugin.

## The method

1. Draft the text.
2. Read it once for the patterns below and mark each one.
3. Rewrite each marked passage as the plain claim it was dressing up. Keep every fact. Add none.
4. Read it aloud. If a sentence adds nothing the reader did not already have, cut it.

Code, commands, paths, quotes, requirement rows in EARS form and link targets stay word for word.

## Patterns, strongest first

### A contrast nobody asked for

"It is not just a cache, it is a way to cut load" names a claim no one made so the second half sounds bigger. State
the second half.

Before: The retry is not about speed. It is about making sure a short outage never reaches the customer.
After: The retry hides short outages from the customer.

Keep a contrast when the first half corrects something the reader really believes.

### A closing line that repeats

A last sentence that restates the paragraph, or a short paragraph such as "That is the real win", asks the reader to
pause without giving them anything.

Before: The lock check compares assertion lines with the recorded red. This keeps tests honest.
After: The lock check compares assertion lines with the recorded red.

### A run-up before the point

Openers such as "Here is what you need to know", "Let's dive in" or "To be clear" announce the point instead of making
it.

Before: Let's look at how the BFF handles a missing layout. Here is the key thing to understand.
After: When the upstream service returns no layout, the BFF answers 404 and logs the order ID.

### A saying that sounds deep

"At its core", "the real question is", "the heart of the matter" and aphorisms dress an ordinary point as a hidden
truth. Replace the saying with the specific claim.

Before: At its core, the issue is trust between the layers.
After: The host app trusts the BFF's response without validating it, so a malformed layout reaches the library.

### Three items because three sounds finished

Check that each item adds an idea. If two say the same thing, keep one.

Before: The change improves speed, reliability and maintainability.
After: The change removes one database call per page, which cuts load time.

### A dash between clauses

A dash lets the writer skip choosing how two clauses relate. Use a period, a comma, a colon or parentheses, and read
the sentence again. A text full of dashes reads machine-written; one or two do no harm, but this plugin's texts use none.

Before: The row is approved, pending a final check, and ready for Build.
After: The row is approved. It needs one last check before Build.

### Big words for small facts

Words such as pivotal, crucial, robust, seamless, vibrant, landscape, showcase and testament mark a fact as important
instead of stating it. Say what the thing is or does. Use "is", "has" and "does" instead of "serves as", "boasts" and
"features".

Before: The adapter serves as a pivotal bridge between the library and the host app.
After: The adapter turns the host app's layout into library elements.

### A rider that adds nothing

A trailing phrase such as "ensuring a smooth experience", "highlighting its importance" or "reflecting a commitment to
quality" attaches a claim to a fact. Keep the fact. Keep the rider only if you can show it.

Before: The form validates each field on blur, ensuring users always see errors immediately.
After: The form validates each field on blur and shows the error under the field.

### Sources nobody can check

"Experts agree", "studies show" and "it is widely believed" stand in for a source. Name the source or cut the claim.

### Bold and headings by habit

Bold on the first words of every bullet, title case on every heading, and a rule line between sections are decoration.
Write headings in sentence case, bold only where a reader must not miss a warning, and turn a list of labelled
one-liners into a sentence or two.

### Chat leftovers

"Great question", "I hope this helps", "Let me know if you want more" and an offer to continue do not belong in a
document, a comment or a pull request. Remove them and keep the content.

### Explaining to the person who knows

A reply in a thread goes to someone who already has the background. Lead with the decision, add the one fact they lack,
and link the rest. A work item comment that restates the whole problem before its answer buries the answer.

Before: As discussed, the layout mapping depends on the order of the steps, and I checked the three cases we talked
about, so I think we should merge the change.
After: I checked the three cases. The mapping holds, so I would merge.

## Check before you send

- The first sentence says what the reader needs, with no run-up.
- No sentence only repeats the one before it.
- Every claim is something you know or have read. A number, name or date in the text came from a source.
- Terms match the glossary, one word per concept.
