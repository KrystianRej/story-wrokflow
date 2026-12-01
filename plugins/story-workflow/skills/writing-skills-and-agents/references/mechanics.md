# Mechanics for skills and agents

Frontmatter, naming and invocation. The writing rules are in `SKILL.md`.

## Frontmatter

A skill:

- `name`: lowercase letters and hyphens, at most 64 characters, the same as its folder. It must differ from the name of a skill in the three product repos and from any public skill it was copied from.
- `description`: single quotes, 10 to 1024 characters. It says what the skill does and when to use it, and holds no steps.
- `user-invocable`: Copilot's extra field. Set it to `false` for a skill only agents load. Leave it out for a skill the developer can type.
- `disable-model-invocation: true` for a skill only the developer may start by name.

An agent file: `name`, `description` in single quotes (50 to 150 characters), `tools` with the least it needs (aliases `read`, `edit`, `search`, `execute`, `web`, `agent`, `todo`), `user-invocable: false` for every agent except the lead the developer talks to, and no `model` field. Body order: who it is, Before you start, Workflow, Rules, Report. Every report ends with a `Lessons:` line.

A skill adapted from a public collection carries, right under the frontmatter, one `source:` line per source file and the licence notice line, as [THIRD-PARTY-NOTICES.md](../../../THIRD-PARTY-NOTICES.md) describes.

## Invocation

Two choices trade the two loads:

- Model-invoked: the skill keeps a description, so an agent can load it on its own and other skills can reach it. The developer can still type its name. The description is the skill's top-level pointer and stays in context every turn: permanent context load in exchange for discovery. Write the description for a model, with the trigger branches. A model-invoked skill made only of reference is a good home for reference several skills need.
- User-invoked: set `disable-model-invocation: true`. Only the developer typing the name can start it, and no other skill can. It costs no context load and spends cognitive load, because the developer is the index. Write the description as a one-line summary for a human.

Pick model-invocation only when an agent must reach the skill on its own, or another skill must. A skill that only ever starts by hand is user-invoked.

Reference that two user-invoked skills both need lives in a plain file outside the skill system, which any skill can point at.

## Splitting by invocation

Split off a model-invoked skill when a distinct leading word should trigger it on its own, or another skill must reach it. The new always-loaded description costs context load, so the independent reach has to be worth it.

## Router skills

When user-invoked skills multiply past what a developer can remember, a router skill cures it: one user-invoked skill that names the others and when to reach for each. It can only hint; nothing but the developer can start a user-invoked skill.
