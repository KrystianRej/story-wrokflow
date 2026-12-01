# ADR template

Use this only when the docs repo has no format of its own (see `SKILL.md`).

Name the file `NNNN-short-slug.md` in the docs repo's decisions folder. Number it by scanning the folder for the highest existing number and adding one.

```md
# <Short title of the decision>

<One to three sentences: the context, what we decided, and why.>
```

An ADR can be one paragraph. The value is recording that a decision was made and why, so fill in sections only when they add something.

Optional sections:

- Status: `proposed`, `accepted`, `deprecated` or `superseded by ADR-NNNN`. Use it when decisions are revisited. Mark an old ADR superseded and link the new one; never delete it.
- Considered options: only when the rejected alternatives are worth remembering.
- Consequences: only when non-obvious downstream effects need calling out.
