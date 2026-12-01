# Deriving the cases

A case list comes from the requirement, written before the code is read. The techniques below work from what the
test object must do, so the tests still hold when the implementation changes and the behaviour does not. They also
review the requirement: a table with an empty cell shows a rule nobody wrote down.

## Partitions

Split each input, output and configuration item into groups the code should treat alike, invalid groups included,
and write one test per group. Outputs and configuration are the groups most often skipped.

Example: a screen shows an invite link built from the environment's host. The configuration groups are local, test
stack and production. The test reads the shown link and opens it on the stack under test. A unit test that writes the
production host as its expected value passes on every stack.

## Boundaries

Test each boundary with the neighbour on each side. A decision meant as `x <= 10` and written as `x = 10` passes at
10 and 11 and fails at 9, so the neighbour inside matters as much as the one across. Apply the same to outputs: the
input at which a shown figure changes.

Example: a cost tile shows spend as a percent of a cap. The output groups are 0, above 0 and under 1%, and 1% and
over. Against a cap of 2,500, 0 shows 0%, 0.01 shows "<1%", and 24.99, 25.00 and 25.01 sit either side of 1%.

## Decision tables

When conditions combine, give each condition a row and each feasible combination a column, with the expected outcome
under it, and write one test per column. Two columns with the same conditions and different outcomes contradict each
other in the requirement. A column with no outcome is a gap.

Example: a field is locked or editable, and has a lock reason or none. Four columns: editable with no reason, editable
with a reason, locked with a reason, locked with none. The last column has no outcome in many requirements.

## State tables

For anything with a lifecycle, list its states (the first, never set up, and the terminal ones, such as paid, closed
or expired, included) and a cell for each state and event. Test every state, every valid transition, and each invalid
transition alone, so one failure cannot mask another. An empty cell is an invalid transition or a gap.

Example: a card is absent, in progress, qualified or paid. The paid state ends with the card leaving. Browser history
is a state table too: open a place, close it, press Back, open the place's address cold, refresh mid-flow. After a
close, Back lands where the person came from.

## States against surfaces

When settings or roles change what surfaces show, put the states and roles down the side and the surfaces across.
Every cell has an expected answer from a requirement; a blank cell is a gap. Test the cells as a table-driven view
model in a unit test, each surface in a few cells as a component, and one end-to-end test per state.

## Combinations of settings

List the dimensions (each setting, each state, each role) and cover every pair. Always include three configurations:
the one that will be live, the fall-back with the toggles you mean to release switched off, and the first-run
defaults. Most failures need only one or two settings together, so not every combination needs a test.

## Properties

A rule that holds over a whole domain gets a property test where the repo's test tool offers one. Strength order: no
crash, type preserved, an invariant, idempotence, a round trip, an oracle. A property is vacuous when it asserts a
tautology or filters out almost every input.

Examples: a percent shows 0 only when the amount is 0 and never falls as the amount grows; saving a snapshot,
changing rows and restoring gives a dump equal to the first.

## A cell with no answer

A cell the requirement does not answer is a gap, never a choice for the test writer. Report the cell, the question it
raises and your recommendation, and write no test for it. Typical gaps: where Back lands after closing a screen, when
a paid card goes away, what a database straight after migrations shows, what a small share of a large cap shows.

Sources: ISTQB CTFL 4.0.1 sections 4.2 and 4.4, and NIST's combinatorial testing project.
