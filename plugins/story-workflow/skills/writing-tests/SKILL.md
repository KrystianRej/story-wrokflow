---
name: writing-tests
description: 'How to write, run and judge tests of every kind (unit, component, route, database, end to end) so they catch bugs: assert the behaviour a requirement row states, derive cases from the row, never write a test that cannot fail, treat slow or flaky tests as defects. Use whenever you write, change, fix, review or delete a test, run a suite and read its results, or are about to say a change is tested.'
---

# Writing tests

A test exists to catch a bug before a person does. Judge every test with one question: if the behaviour this test
names were broken, would the test fail? A test that stays green whatever the code does costs time on every run and
makes a broken change look safe.

This skill holds the method for any stack. The traps of one stack (its runner, its fixtures, its flags) live in that
repo's own skills; read them too. Which layer proves which kind of row is in the `test-layers` skill. Writing tests
before code, with recorded reds and locks, is the `test-first` skill.

## Every time you run tests

A run is also a review of the suite. After every run, green or red, look for:

- Slowness. Read the timing: the slowest tests and files, and anything over its layer's budget (section 6).
- A test that asserts buggy behaviour. A green test that asserts what you know is wrong is a bug in the test. Make
  it assert the right behaviour (section 1), even if it then fails, and fix or report the code.
- A test that proves nothing, or nothing still needed: one of the patterns in section 2, a check on a feature that
  no longer exists, a check on the framework instead of your code, or a repeat of what a cheaper layer already
  proves. Delete it, or move the check to the layer where it belongs (section 4).
- An end-to-end test that does not read the page: it asserts only an API answer, a status attribute or a URL, or
  clicks through whatever appears. Extend it to check what the screen shows (section 5).
- Skips, retries and flakiness (section 7), and the warnings a green run printed. An unhandled rejection or a console
  error inside a passing test often means it is not testing what it claims.

Then act. Fix what belongs to the area you are working in, in the same change. For the rest, report each finding
with the fix you propose. A green run is no reason to pass over a finding in silence.

Keep the whole output of a run. Save it to a file and search it (`Select-String -Pattern 'FAIL|Tests:|not ok'`),
because cutting a run's output to its last lines once threw away which test failed.

## 1. Assert what should happen, not what the code does

- Take the expected result from the requirement row, the design doc, an ADR, the law or what the user sees, and
  write it down before you read or run the implementation. Running the code and pasting its output in as the
  expectation enshrines whatever bug it has today.
- Every expected value has a source: a row, an ADR or the design, with the row's ID in the title as the profile's
  `test-title-rule` says (for example `[FR-LOCK-3] shows the reason under a locked field`). A case none of them
  answers is a gap: put it in `questions.md` with your recommendation and write no test for it. The value is never
  yours to choose.
- When you know the current behaviour is wrong, the test asserts the right behaviour and fails. Fix the code, or if
  the fix is out of scope, report it. Asserting the wrong value "for now" hides the defect.
- When a test fails, decide which side is wrong before touching either. Edit a test only when the source shows the
  test was the wrong side, and say so with the source.
- Assert exact values where they are knowable: the number, the full text, the whole list in order. `toBeTruthy`,
  `toBeDefined`, `length > 0` and `toContain` pass for many wrong answers.
- Read the code under test against its source of truth while you write. Every place they disagree is a finding,
  even where no test of yours reaches it.

## 2. Never write a test that cannot fail

| Pattern | Why it proves nothing |
| --- | --- |
| A mock returns X and the test asserts X | It tests the mock |
| The unit under test is mocked, or everything around it is | Only the wiring runs |
| The expected value is computed with the same logic as the code, including a helper in the test that re-implements the rule | A shared bug passes. Set up known inputs and write the expected literals |
| No assertion, or the assertion sits in a loop or branch that may not run | An empty list passes |
| `not.toThrow()` as the only check | Any wrong result passes |
| A try/catch that swallows the failure | The failure disappears |
| A snapshot updated without reading it | It records whatever happened |
| A skipped or self-skipping test reported green | Nothing ran |
| A constant asserted against a copy of itself, or an expected value copied from a production constant | It passes after every change of the constant |
| A data-driven or generated test that ran zero cases | Nothing ran. Report the executed count and treat zero as a failure |
| Only a deliberate decision can fail it (a constant's value, exact wording where behaviour is the rule) | It fires on every redesign and sleeps through bugs. Test the behaviour that depends on the decision |
| An absence ("not called", "silent") asserted on one mock while the behaviour has another way out | It stays green when the behaviour returns by the other way. Assert on the channel the person or system sees |

When a ruling brings behaviour back or takes it away, search the change's own tests for claims it reverses ("not
shown", "no longer", "does not") and check which call each one watches.

Before the body of a test, name the production change that would make it fail. If you cannot name one, test
something observable.

See it fail once. Write the test before the fix and watch it go red, or break the code or flip the expected value for
a moment. Red means the test reached its assertion and the assertion failed. A file that fails to load or a test that
throws before its assertion is not red yet: add the stub the interface names (a signature and a neutral return) and
run again. A new test that passes on the old code tests behaviour that already exists, or nothing. A bug fix starts
with a test that reproduces the bug.

## 3. Derive the cases, then cover the edges

Before writing tests for a row, a flow or a unit, write its case list from the requirement, never from the code,
with the technique that fits the rule. `references/test-design.md` holds the methods with an example of each:

- A value with ranges or kinds: partitions of inputs, outputs and configuration, invalid ones included; then just
  under, at and just over every boundary.
- Conditions that combine: a decision table with one test per feasible column.
- Anything with a lifecycle: a state table with every state (the first and the last included), every valid
  transition, and each invalid one tried alone.
- Settings, roles or program states that change what a surface shows: states against surfaces, every pair of
  settings, always the configuration that will be live and the first-run defaults.
- A rule over a whole domain (rounding, formatting, a round trip): a property test where the repo's test tool has
  one.

A cell no requirement answers is a gap (section 1). Then go through this list for each unit and test what applies:

- empty, null or missing input; zero, one and many items;
- invalid input, and each way the code is meant to refuse;
- duplicates, ordering, and the same request sent twice (a double submit);
- dates and times: time zones, daylight saving, month and year ends, leap years;
- money: precision, rounding, currency, negative and zero amounts;
- a conversion between two sides: a rate other than 1:1 and figures of different lengths;
- a figure derived from another: a small value against a large one, so a rounding that shows 0% beside a non-zero
  amount fails;
- a value that differs between environments (a host, a URL, a key): read it from the environment under test;
- text: unicode and diacritics, very long values, surrounding whitespace;
- permissions: another user's resource, a missing role;
- a dependency that fails: a timeout, a 500, an empty or malformed answer;
- a failure halfway through: nothing half-written is left behind;
- "unknown" versus "no": a service that did not answer is not "not found", and a question never asked is not "false".

For each flow, list every way it can end (success, each refusal, each error) and give each one a test that reaches it.

## 4. Choose the layer by what the oracle needs

The oracle is what a test compares against. Put each check at the cheapest layer that has its oracle, and prove
nothing at two layers.

- Unit: pure logic and its edge cases. Many small, fast tests.
- Component: one element or page at its own interface, with its collaborators faked at the boundary.
- Integration and route: the boundary with real infrastructure, such as the real database or the real HTTP route.
  Mock only what is outside your own system.
- End to end: whole flows through the real screens and the real backend, one test per way a flow ends. One card or
  one button alone is a component test.
- Layout, scroll, focus visibility and browser history exist only in a real browser. A jsdom test has none of them.
- Build fixtures from what the real boundary returns (the real client's format and codes) and pass them through the
  real mapper. A fixture written in the consumer's own vocabulary hides the bug at the boundary.

## 5. End-to-end tests read the page

- A test drives a whole flow from the first action a real person takes to the screen that ends it. When a flow
  varies by a kind of subject, organise the tests by that variant.
- Assert what a person sees: exact texts, values, dates, counts, and the absence of what must not be there. A page
  can show the wrong thing while the API answers right, so backend state, a status attribute or a URL alone proves
  little.
- Assert a list on screen whole and in order, never one item. A second, legitimate item then fails a one-item check
  for the wrong reason, and an unexpected item passes it.
- Assert the page holds still around every loading state and every element that arrives: each watched element keeps
  one box. Hold the response back so the loading state is really on screen, and start the watch before the first
  key or click.
- A rule the screen states (a hint, a limit, a range) is a requirement. Test it at that field on its own: each end,
  just past, far past, malformed. Assert the message at the field and that nothing was sent.
- History is behaviour: after each close, cancel and done, press the browser's Back and assert where it lands. Open
  each place's deep link cold. Refresh mid-flow.
- After a refused submit, the focused element is the field at fault and it is in view.
- Every element that appears has a test for when it goes away, on each surface that shows it.
- Write the expected copy out in the test, in one shared helper per feature. Importing it from the app's
  translation files lets a wrong sentence pass.
- Handle only the states the scenario expects. A helper that clicks through whatever appears turns an unexpected
  state into a pass.
- Use stable selectors (test ids, roles, labels), never CSS paths or positions.
- Wait for conditions, never for time.
- A new helper (a walk, a world builder) is proved by one smoke test before the tests that use it. A helper never
  swallows a step with an empty catch.
- A baseline image changes only with a look change the product owner approved. A red image comparison is a finding to
  report, never a baseline to refresh.

## 6. Speed is a signal

A slow test usually means something is wrong in the test or in the design. Treat it as a defect.

- Rough budgets: a unit test in milliseconds (over about 100 ms is suspect), a unit file in seconds, an integration
  test in seconds, an end-to-end flow in about a minute.
- Usual causes: a real network call or a sleep in a unit test; fixed timeouts instead of conditions; expensive setup
  repeated per test instead of per file; proving through the UI what a unit or route test could prove; huge
  fixtures; retries hiding a flaky test.
- After each run, look at the slowest tests and fix the outliers. Raising a timeout without finding out why the test
  is slow only hides the cause.
- A test that waits out a window the product enforces (a grace period, an expiry, a rate limit, a polling
  interval) is slow by design. Make the window a setting whose default is the production value, shortened in the
  test environment and refused in production, and keep one test at the production value where the window itself is the
  behaviour.

## 7. Deterministic and independent

- A test gives the same answer in any order, at any time, on any machine: inject the clock, seed randomness, pin the
  time zone and locale, and create fresh identifiers per run.
- A lane pins every setting its assertions depend on (a feature flag, a mode, a limit) in its own config, so a
  developer's local settings cannot change the result.
- Flaky is broken. Find the cause (a race, shared state, time, order) and fix it. A retry is a detector: a test that
  passes on retry is reported as flaky with its cause. Reproduce it by running the one test in a loop.
- A serial group holds only steps that depend on each other. Independent flows are separate tests.
- Every test creates what it needs and leaves nothing that changes another test's result. It closes what it opens
  (pages, servers, connections) in a `finally` or an after hook.
- When failures appear far from your change, check the environment before the code (a restarted server, a stale
  build, two runs on one database, stale reference data) and prove it.

## 8. Setup

Each test or worker creates its data through builders with safe defaults. Seeds hold only the domain data
production also has. A first-run test starts from a database straight after migrations. A window a test would wait out
is a setting or an injected clock. Doubles replace what is outside your own system, never your own modules.

## 9. Readable tests and failures

- The name states the behaviour and its expected result ("refuses a close before the list is checked"), never "close
  test 2".
- Arrange, act, assert. A unit test has one reason to fail; an end-to-end test follows one flow to one ending.
- A test holds no logic that computes its own expected value. A table of inputs and expected outputs is fine.
- Label assertions so a failure says what differed and where.

## 10. Before you say "tested"

- Run the tests you touched and the suite that owns the code. Report the counts, and say what you skipped or could not
  run.
- Each new or changed rule, computed value, bug fix and flagged row has a test that fails without it, with a red
  recorded at an assertion (the `test-first` skill). Your own account of a red run is no proof.
- Every cell the derivation found unanswered is reported.
- A green run with skips is not green until you have read what skipped and why.
- Before you call a feature tested, list every path through it and check that each has a test reaching its end.
- On changed lines of money, concurrency, auth or erasure code, run mutation once (`references/mutation.md`).
