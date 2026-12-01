# Design doc template

Use this only when the docs repo has no format of its own (see `SKILL.md`). Write it for a big story only: a new capability, a contract change, or work in all three repos.

```md
# <Story title>: design

Work item: <id>. Status: draft | approved by <name> on <date>.

## Problem

<What the story must achieve and why, in a few sentences. Link the capability rows it adds or changes by ID.>

## Decisions

<One entry per decision: the choice, the alternatives considered, the reason. A decision that passes the ADR test links its ADR.>

## Shape

<Per repo (component library, host app, BFF): which modules change, which interfaces are new or changed, where the seams sit. Use the words of `designing-modules` for this part.>

## Contracts

<Every shape that crosses a repo boundary: request, response, event, schema. For a changed contract: the order the repos ship in, and how the old shape keeps working until the last repo has shipped.>

## Proof

<Which test layer proves which row. Link `test-layers`.>

## Open questions

<Anything still unsettled, each with who answers. Empty before approval.>
```

The doc links rows and ADRs and never copies a rule from them.
