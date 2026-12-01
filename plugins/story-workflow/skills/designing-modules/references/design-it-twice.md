# Design it twice

Use this only when the developer asks to explore alternative interfaces for a chosen candidate. Your first idea is unlikely to be the best. Each alternative costs a separate agent run, so keep it to the candidate the developer named.

## Steps

1. Frame the problem space in a message to the developer: the constraints any new interface must meet, the dependencies it relies on and their category (see `deepening.md`), and a rough illustrative code sketch that makes the constraints concrete (a sketch, not a proposal).
2. Hand three briefs to subagents through your `task` tool, one per design constraint, each with a fresh context and none allowed to edit files. Each brief holds file paths, coupling details, the dependency category, what sits behind the seam, the vocabulary of `SKILL.md` and the project's glossary words. Constraints, one per brief:
   - Minimise the interface: one to three entry points at most, maximum leverage per entry point.
   - Maximise flexibility: support many use cases and extension.
   - Optimise for the most common caller: make the default case trivial.
   A fourth brief, when cross-seam dependencies exist: design around a port and adapters.
3. Each agent returns the interface (types, methods, parameters, invariants, ordering, error modes), a usage example, what the implementation hides behind the seam, the dependency strategy and adapters, and the trade-offs (where leverage is high and where it is thin).
4. Present the designs one after another, then compare them in prose by depth, locality and seam placement. Give your own recommendation, and propose a hybrid when elements combine well. Be opinionated: the developer wants a strong read, not a menu.

Done when: the developer has seen every design, your recommendation, and has chosen one, or asked for a hybrid.
