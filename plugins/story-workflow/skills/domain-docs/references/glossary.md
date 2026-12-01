# Glossary template

Use this only when the docs repo has no format of its own (see `SKILL.md`).

```md
# <Context name>

<One or two sentences on what this context is and why it exists.>

## Language

**Order**:
<One or two sentences saying what it is.>
_Avoid_: Purchase, transaction

**Invoice**:
A request for payment sent to a customer after delivery.
_Avoid_: Bill, payment request
```

Rules:

- Pick the best word for a concept and list the others under `_Avoid_`.
- Keep a definition to one or two sentences. Say what the thing is, not what it does.
- Include only terms specific to this project. General programming concepts (timeouts, error types, utility patterns) stay out even when the project uses them a lot. Ask: is this concept unique to this context?
- A definition never restates a rule. Name the term; the capability row states the rule.
- Group terms under subheadings when clusters appear; a flat list is fine for one cohesive area.

When the docs repo keeps one glossary per context, put the term in the glossary of the context the story belongs to. When the context is unclear, ask the developer.
