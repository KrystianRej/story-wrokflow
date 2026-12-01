# Platform tests: the stub, the catalogue and the checks that keep them honest

Platform tests (layer 4) run the real host app, the real BFF with its database and the real library, at the version
the host app installs, in a real browser. The upstream service and the other services behind the BFF are replaced by
one stub. The stub is built from the shape of those services' responses and nothing else: nobody reads or tries to
understand the services themselves. For the upstream service the shape is its API description file.

Everything lives in the BFF repo, in a folder of its own: the tests, the stub, the synthetic layouts, the live
layouts and the one command that starts the stack. Most capability work happens in the BFF's mapping, and the BFF
already holds the upstream contract, so a BFF change and its tests land in one pull request. The host app repo can run
the same tests.

## Kinds of platform test

| Kind | What it proves | Written by | Named after |
| --- | --- | --- | --- |
| Example test | one example under one capability row, with its own synthetic layout | the developer building the capability, in its pull request, from QA's case | the capability row it proves |
| Shared-code test | two or more capabilities that share code, meeting in one layout | the developer, from the cases QA designs where such capabilities meet | every row that decides its expected result |
| Regression test | a platform bug that escaped to exploration, layer 5 or production | QA writes the case, the developer writes the test failing, and the fix makes it pass | the row it breaks, or a new row |
| Live layout test | every live layout opens with no error and no unknown element | a developer adds each layout; the test is one data-driven file | its non-functional row |
| The harness: stub, layout format, builders, stack command, run report | that the tests can run at all | developers | code, not a test |

Cases where capabilities share code come from the rows, one per example. At refinement the developer names the other
capabilities whose code the change touches, found from the capability index, and QA adds a case where they meet.
Three-way cases are added by hand only where a requirement names three capabilities.

## The upstream stub

- Separate from production. The stub's code stays in its own folder and the BFF loads it through one loader file, only
  when a stub setting is on and the environment name is on an allow-list of local and development environments.
  Production never loads it. A lint rule fails if any production module other than the loader imports the stub.
- Modelled from the shapes. Every answer the stub gives for a status the API description documents is checked against
  that file. A call the file does not describe takes the BFF's own types. The contract check confirms the real
  services still match.
- State per order. A scenario lists an order's steps. Each step holds the required action and layout the upstream
  service returns. A save is recorded as received, its values are kept, and the order moves to the next step after the
  number of saves the step sets (one by default). Back moves it one step back. Reads return what was saved.
- No logic beyond the API description. The stub answers with every status code the file documents, under the
  condition the file gives. A flow that branches on an answer is two scenarios. Undocumented behaviour is never
  guessed: the tech lead settles it with the service's owners.
- Control and faults. A control API binds a scenario to an order ID, reads the recorded requests, moves a step and
  resets. A scenario can add a delay, an error or a dropped connection to any call.

## The catalogue

The catalogue holds synthetic layouts per component and state, spoke and display-group layouts included, written
with the stub's layout builders. Developers, QA and UX pick one on the local stack and open it in the host app. The
same entries are the platform tests' inputs: every test case's layout is a catalogue entry, and the live layouts join
it too.

A developer who adds a library component also adds its examples to the docs repo: one per state, at least empty,
filled, error, disabled or locked, display mode, very long text and a narrow screen. The examples show the component on
its own with a hand-written configuration. They cannot show the layout as the BFF maps it with prefill, locks and
dynamic values, validation from the schema, several attributes on one page, steps and the dashboard, or the value
sent upstream. So the exploratory session that counts for a release runs on the local platform stack or on the test
environment, opening the component's catalogue entries one per state.

## Adding a new field: the steps

A new field type, or a new option on a field, changes the field-types capability. It goes through these steps in one
story:

1. Requirements: new business rows in the field-types capability file, approved by the product owner.
2. QA's cases: one example case per example in the rows, plus a case where the field meets another capability whose
   code the change touches.
3. Catalogue entries: one per state of the new field, built with the stub's builders.
4. Tests: one new platform test per case, in the same pull request as the code, each named after its row. No existing
   test gains assertions for the new rows.
5. Before merge: the whole platform suite runs, so the new cases and every existing test pass together.

## The contract check

The stub copies the shapes of the services' responses. If the upstream service changes a response, the platform tests
keep passing against a stub that no longer matches. The contract check calls the real services the stub replaces,
upstream first, on the test environment, and checks that each response still has the shape the stub uses. It checks
shapes only, never behaviour, so it stays small and fast.

It lives beside the platform tests, developers write and own it, and it runs on each deploy to the test environment and
before a release or a deployment to a higher environment. A failure names the call and the field that differ. Either
the stub is out of date, and developers update the shapes and the stub and rerun the platform tests, or the service
broke its contract, and the team raises it with that service's owners.

## The layout drift check

The contract check cannot see a change to what a product configures: a changed layout still has the right shape. If
the upstream service changes a live product's layout and nobody tells the team, the copy in the repo is out of date
and every test passes. The drift check closes that gap.

It fetches each live product's layout from the source the collection procedure records, compares it with the copy,
and reports each difference by product, step and field. A developer refreshes the copy and runs the platform tests on
it, and QA checks whether the changed layout needs a new case. A failure means the code mishandles a valid layout: QA
writes the regression case and a developer the failing test, as for any escaped bug. It lives beside the contract
check and runs whenever the contract check runs. Whoever changes a live product's layout upstream raises a product
configuration story or tells QA; the drift check is the safety net for when that is forgotten.

## What the library tests and what it leaves to layer 4

| Check | Library | Layer 4 |
| --- | --- | --- |
| What a wrapper adds to its inner element, a form's and a flow's rules, every state and boundary, accessibility per state, the library's own key handlers | yes | no |
| How an inner element from another team behaves inside (typing, dropdowns, focus, its look) | no, that team's | only as part of a capability walk |
| The reuse check: the generic core loads nothing from the adapter | yes, only the library's build sees the import graph | no |
| The adapter's events, their order, readiness, the value shape it hands over | yes | sees the result on screen and in what reaches upstream |
| An acceptance criterion as the customer sees it | no | yes, one test per case |
| The host app's handling of the library's events: the Next button, hidden buttons, moving between steps | no | yes |
| The BFF's mapping meeting the library | no | yes |
| Whole-page accessibility, focus across the host app's frame, text wrapping in the real page | no | yes |
| Every live layout opens with no error | a captured subset as fixtures while a migration runs | yes, all of them |

A library test never proves an acceptance criterion. It carries library row IDs only.
