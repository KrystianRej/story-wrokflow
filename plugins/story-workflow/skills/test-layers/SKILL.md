---
name: test-layers
description: 'The five test layers across the component library, the host app and the BFF, and which layer proves which kind of requirement row: library tests, host app tests, BFF tests, platform tests across the whole chain, product end to end. Use when choosing where a test belongs, planning the proof for a row, writing or reviewing a platform test, or deciding what the end-to-end layer keeps.'
---

# Test layers

Three repos make one product. The component library renders forms from generated layouts. The host app embeds the
library and talks to the BFF. The BFF maps what the upstream service sends into layouts for the host app. A
behaviour is proved at the cheapest layer that can see it, and at one layer only. This skill says which layer that
is. How to write a test in any layer is the `writing-tests` skill, and each repo's own skills hold the stack's
traps.

## The five layers

| # | Layer | What it proves | Real | Faked |
| --- | --- | --- | --- | --- |
| 1 | Library tests | each component, form and feature of the library at its own interface, and the adapter's events and values | the library, in a real browser | the host app, external packages |
| 2 | Host app tests | the host app's own logic: state, effects, guards, pages, calls to the BFF | host app code | the BFF, the store and the library's elements, inside the test |
| 3 | BFF tests | layout mapping, prefill, strategies, calls to the services behind it, routes, the database, the mapping of every live layout, the response types | BFF code, a real database for database tests | the services behind the BFF |
| 4 | Platform tests | each capability through the whole chain: the layout from the upstream service, the BFF's mapping, the host app, the library on screen, and what goes back upstream | host app, BFF with its database, library, a real browser | the upstream service and the other services, through the upstream stub |
| 5 | Product end to end | real products work on real services: configuration, deployment, sign-in, real data reaching the upstream service | everything, on a test environment | nothing |

Layer 4 proves what a capability does. Layer 5 proves that real products are configured and deployed right.
Exploratory sessions by QA cover what no case foresaw, on a running system.

The profile's `## Commands` names the command per layer: `test-component` for library and host app component tests,
`test-unit` for pure logic, `test-route` and `test-database` for the BFF, `test-platform` for layer 4. Use the
command; never guess the runner.

## Which layer proves which row

Find the row's kind, then the layer. When two layers could prove it, take the lower one.

| The row says | Layer |
| --- | --- |
| a pure rule, a mapping or a computed value in one repo | 1, 2 or 3 as a unit test, in the repo that owns the code |
| what one library element or form does at its interface, its states, its keys | 1 |
| the adapter's events, their order, readiness and the value shape it hands over | 1 |
| what the host app dispatches or shows for a store state | 2 |
| the request the host app sends to the BFF and its handling of each answer | 2 |
| what the BFF sends for a given upstream layout (mapping, prefill, locks, dynamic values) | 3, as one literal for the mapped response |
| a route's path, status, body shape or refusal without a token | 3, route test |
| a table, an entity or a migration | 3, database test |
| a capability as the customer sees it, through the whole chain | 4 |
| what reaches the upstream service when a customer submits | 4, asserted on the stub's recorded requests |
| every live product layout opens with no error and no unknown element | 4, one data-driven test |
| layout, scroll, focus across the page, text wrapping in the real page, whole-page accessibility | 4 |
| a product's configuration (which fields are locked, required, hidden; its copy; its steps) | 5 |
| what a product must not show | 5 |
| data reaching the real upstream service | 5 |

A library test names only library rows. A capability row has no home in the library, so the library row that serves it
cites the capability in its Source, and the platform test proves the capability. A layer 4 test never repeats what a
library or BFF test already proves; it checks what only the whole chain can show.

A rule of thumb: if a check needs the host app or the BFF to be real, it belongs to layer 4. If it can be seen at the
adapter's interface, it belongs to layer 1, where it runs in seconds on every pull request.

## Layouts are data

A layout is the JSON the upstream service sends for a form: its steps, fields, locks, prefilled values and rules. The
platform tests treat layouts as test data, in two kinds.

Synthetic layouts are written for a test case with the stub's layout builders, one per case. Each must really set what
its case needs: a lock test whose layout has no lock reason proves nothing about reasons. Cases that act on single
fields may share one layout; cases that act on the whole page get their own.

Live layouts are copies of the layouts real products use, with personal data removed. They are used twice: every live
layout must open with no error and no unknown element, and each product's configuration of a capability becomes one of
that capability's synthetic cases.

A layout may name an element the BFF or the host app does not know, or be ahead of the deployed code. What happens
then is a requirement row with a platform test, like any other behaviour.

## Platform tests

`references/platform-tests.md` holds the upstream stub, the catalogue of synthetic layouts, the contract check and the
layout drift check. The rules every platform test follows, on top of those in `writing-tests`:

- It reads the page: the text, values and fields a customer sees, and what must not be there. A URL, a CSS hook or the
  presence of an element proves little.
- When the row is about what the upstream service receives, it asserts the requests the stub recorded.
- It never waits out a real window such as a polling interval. The test stack shortens it through a setting.
- Each test uses its own order or record ID on the stub, so tests run in parallel without seeing each other.
- New behaviour gets new cases, each named after its new row. An existing test never gains assertions for another row.
- A test is named after the row it proves, with the row's ID in the title as the profile's `test-title-rule` says.

Platform tests are heavy: each run starts the host app, the BFF, its database and the stub. They run on demand while
a pull request is open, are required before merging to the main branch, and run before a release. They never run on
every push. Layers 1 to 3 run on every push of their own repo.

## What layer 5 keeps

Layer 5 keeps product journeys only: the journey from invite to submit with the product's configured steps and copy;
a check that the configuration took effect on each field the product's field list marks as locked, required or
hidden; the checks of what the product must not show; and data reaching the real upstream service.

Every assertion about how a capability behaves moves to layer 4 as an example under a capability row. A layer 5 copy is
deleted only after its layer 4 replacement is green on the main branch, so coverage never has a gap.

## Who does what

| Role | Work |
| --- | --- |
| Product owner | writes the need and the examples the business knows, approves the acceptance criteria and any fixed platform text |
| Developer | writes all test code in all layers, owns the platform harness, the stub, the layout builders and the contract check; names, at refinement, the other capabilities whose code a change touches |
| QA | designs every platform test case with its expected result: each example, the cases where capabilities that share code meet, and a regression case for each escaped bug; reviews each platform test for expected values and coverage; owns layer 5 and its test code; runs exploratory sessions |
| The agents | draft tests and rows for the people above. They never decide an expected value, never write a fixture by hand, never change a test so that it passes |

QA designs the case and its expected value, and a developer writes the code. The expected value stays with the person
who designed the case. A `test-writer` agent that meets a case with no designed expected value stops and reports a
gap.

## A change through the layers

1. Refinement turns the need into acceptance criteria with examples. QA completes the examples with edge cases and
   cases where capabilities that share code meet. Each example is a test case with its expected result.
2. The library change and its layer 1 tests, then a library release if the story needs one.
3. The host app change with its layer 2 tests, built so today's layouts keep working.
4. The BFF change with its layer 3 tests, and the platform tests: one test per designed case, with one synthetic layout
   per case.
5. Review: developers review the code, platform tests included. QA reviews every platform test for expected values and
   coverage.
6. Merge with the platform tests green, deploy to the test environment, run the layer 5 smoke tests.
7. An exploratory session from the story's charter. Anything unforeseen becomes a new example, row or story.

A capability is done when its platform tests pass. A product built only from existing capabilities adds no rows: its
layout joins the live layouts, its configuration seeds synthetic cases, and its journeys join layer 5.
