---
name: writing-skills-and-agents
description: 'How to write or edit a skill, an agent file, a plugin rule or a step file so an agent follows it the same way every run. Use when a lesson changes a skill or an agent, when creating one, or when reviewing a change to one.'
---
source: mattpocock/skills@d1478fcb140db0b93c0c8df17bcfd311844749d0 skills/productivity/writing-for-agents/SKILL.md
source: mattpocock/skills@d1478fcb140db0b93c0c8df17bcfd311844749d0 skills/productivity/writing-for-agents/SKILL-MECHANICS.md
Adapted from Matt Pocock's skills, MIT licence (see [THIRD-PARTY-NOTICES.md](../../THIRD-PARTY-NOTICES.md)).

# Writing skills and agents

Reference for writing any document an agent reads. The packaging differs, the writing does not: the same levers make each kind predictable, because the agent takes the same process every run, even when its output differs.

The kinds of document in this plugin:

| Kind | File | Reader loads it |
| --- | --- | --- |
| Skill | `skills/<name>/SKILL.md` and its `references/` | by its description, or by name from a step file |
| Agent | `com.github.copilot/agents/<name>.agent.md` | when another agent hands it work, or the developer picks it |
| Plugin rule | `com.github.copilot/rules/` | always, inside its scope |
| Step file | a step file of the `story` skill | when the step starts |

For frontmatter, naming and the invocation choice, read [references/mechanics.md](references/mechanics.md). For the house rules every Markdown part follows (the reader, the length, the names to avoid, the plain-prose rules), read [references/house-rules.md](references/house-rules.md).

## Context pointers

A context pointer is a reference held in the agent's context that names material outside it and says when to reach for it. A skill's description is one; a line in a step file naming a skill is the same object. The pointer's wording, not its target, decides when the agent reaches the material and how reliably. A must-have target behind a weak pointer is a variance bug: sharpen the wording first, and inline the material only if sharpening fails.

A pointer states what the material is and lists the branches that should trigger it (a branch is a distinct case the document handles). Always-loaded words cost on every turn, so prune them harder than the body:

- Put the leading word first.
- One trigger per branch. Synonyms for one branch are one branch written twice.
- Cut identity the body already carries.

## The two loads

Context load is the cost of always-loaded material: a description, a rule, anything in the window every turn. Cognitive load is the cost on the human: which documents exist and when to reach for each. Material reached only through a pointer escapes context load at the price of the pointer's line; material with no pointer rides entirely on cognitive load.

## Information hierarchy

A document holds steps (the ordered actions) and reference (definitions, rules, facts consulted on demand). Place each piece on a ladder by how immediately the agent needs it:

1. In-file step: what the agent does, in order.
2. In-file reference: consulted on demand. A flat set of rules is fine here.
3. Disclosed reference: a separate file reached by a pointer and loaded only when the pointer fires.

Push too little down and the top bloats. Push too much and you hide what the agent needs. Branching is the cleanest test: keep inline what every branch needs, and move behind a pointer what only some branches reach. Reference left inline among steps buries them and makes attending to them a coin flip.

Keep a concept's definition, rules and caveats under one heading, so reading one part brings its neighbours.

A document that is simply too long thins attention across the excess. About 200 lines is the limit for a `SKILL.md`; cure sprawl by disclosing reference and splitting by branch or sequence.

## Steps and completion criteria

Every step ends on a completion criterion: the condition that tells the agent the work is done. Write each as a line starting "Done when:", with a result the agent can check, such as a command's exit code, a file that exists, or a ledger line.

- Clarity: can the agent tell done from not done? A vague bound ("understanding reached") invites premature completion, where attention slips to being done. Sharpen the bound first. Only when it stays fuzzy and you see the rush, hide the later steps by splitting the sequence across a real context boundary (a hand-off to another agent). Splitting inline hides nothing.
- Demand: how much it requires. "Every modified model accounted for" forces more digging than "produce a change list". Demand also binds flat reference: "every rule applied" works like "every step done".

The strongest criteria are checkable and exhaustive.

## When to split

Split one document in two only when the cut earns its cost. Split by sequence when the later steps tempt the agent to rush the one in front of it. Merging sequences exposes each step's later steps to what follows. Split by invocation as described in `references/mechanics.md`.

## Leading words

A leading word is a compact concept the model already knows and thinks with while running the document (lesson, tracer bullet). Repeated as a token and never as a sentence, it anchors a whole region of behaviour in few tokens. It anchors twice: in the body, where the agent reaches for the same behaviour each time the word appears, and in a pointer, where the same word in your prompts, docs and code links the agent to the material.

Replace a triad spelled out at three places, or a pointer that spends a sentence gesturing at one idea, with one word. "Fast, deterministic, low-overhead" becomes tight. "A loop you believe in" becomes red (the loop goes red on the bug, or it does not). Reach for an existing word first; a made-up word recruits no priors and costs its definition.

State what to do. A prohibition drags the forbidden behaviour into context and makes it more available. Write the target behaviour ("write one-line comments") and keep a prohibition only as a hard guardrail you cannot phrase positively, paired with the positive target.

## Pruning

- Keep each meaning in one place; other files link to it. Duplication costs tokens and inflates a meaning's prominence beyond its rank.
- The environment is a source of truth too: `package.json` scripts, config files, the folder layout, `--help` output. A document that restates them is a cache that goes stale. Cache only what the agent cannot find by looking: the unwritten convention, the reason behind a choice, the gotcha no config confesses.
- Check each line for relevance: does it still bear on what the document does? Shorter documents stay relevant more easily. Without pruning, stale layers settle because adding feels safe and removing feels risky.
- Hunt no-ops sentence by sentence: an instruction the model already obeys by default pays load to say nothing. Delete the whole sentence rather than trimming words. A leading word too weak to beat the default ("be thorough") is a no-op too; use a stronger word.

Done when: every step ends in a "Done when:" line, every meaning has one home, each pointer has one trigger per branch, and the file is within its line limit.
