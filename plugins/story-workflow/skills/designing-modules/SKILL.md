---
name: designing-modules
description: 'Design deep modules and place seams for a big story''s design doc. Use when a design doc needs an interface designed or improved, when deciding where a seam goes, or when code must become easier to test or navigate.'
---
source: mattpocock/skills@d1478fcb140db0b93c0c8df17bcfd311844749d0 skills/engineering/codebase-design/SKILL.md
source: mattpocock/skills@d1478fcb140db0b93c0c8df17bcfd311844749d0 skills/engineering/codebase-design/DEEPENING.md
source: mattpocock/skills@d1478fcb140db0b93c0c8df17bcfd311844749d0 skills/engineering/codebase-design/DESIGN-IT-TWICE.md
Adapted from Matt Pocock's skills, MIT licence (see [THIRD-PARTY-NOTICES.md](../../THIRD-PARTY-NOTICES.md)).

# Designing modules

Design deep modules: a lot of behaviour behind a small interface, placed at a clean seam, testable through that interface. The aim is leverage for callers, locality for maintainers and testability for everyone. Use it for the shape part of a big story's design doc.

## Vocabulary

These nine words describe the design itself. Use them exactly inside the design doc's Shape section, so a design reads the same way every time.

Framework names keep their framework meaning everywhere. A Lit component, an Angular component, service, directive or NgModule, and a NestJS module, controller, provider or service are real parts of the repos, and a design names them as they are. When a design word could be mistaken for a framework word, write the full phrase: "deep module" against "NestJS module".

Module: anything with an interface and an implementation. It does not depend on scale: a function, a class, a package or a slice across tiers. Avoid "unit" for this idea.

Interface: everything a caller must know to use the module correctly: the type signature, and also invariants, ordering constraints, error modes, required configuration and performance characteristics. Avoid "signature", which covers only the type-level surface.

Implementation: what is inside a module, its body of code. It differs from an adapter: a small adapter can have a large implementation (a database repository) and a large adapter a small one (an in-memory fake). Say "adapter" when the seam is the topic, "implementation" otherwise.

Depth: leverage at the interface, the amount of behaviour a caller or a test can exercise per unit of interface they have to learn. A module is deep when a large amount of behaviour sits behind a small interface, and shallow when the interface is nearly as complex as the implementation.

Seam: a place where you can change behaviour without editing in that place; the location where a module's interface lives. Where the seam goes is its own design decision, separate from what goes behind it. Avoid "boundary", which also means a bounded context.

Adapter: a concrete thing that satisfies an interface at a seam. It names a role (the slot it fills), not what is inside.

Leverage: what callers get from depth. One implementation pays back across many call sites and tests.

Locality: what maintainers get from depth. Change, bugs, knowledge and verification concentrate in one place instead of spreading across callers.

## Deep and shallow

A deep module has a small interface (few methods, simple parameters) and a deep implementation (complex logic hidden). A shallow module has a large interface and a thin implementation that only passes calls through. Avoid shallow ones. When designing an interface, ask whether you can reduce the number of methods, simplify the parameters, or hide more complexity inside.

## Principles

- Depth belongs to the interface, never to the implementation. A deep module can be built from small, swappable parts; they are simply not part of its interface. It can have internal seams (private, used by its own tests) as well as the external seam at its interface.
- The deletion test: imagine deleting the module. When the complexity vanishes, it was a pass-through. When the complexity reappears across many callers, it was earning its keep.
- The interface is the test surface. Callers and tests cross the same seam. A need to test past the interface says the module has the wrong shape.
- One adapter makes a hypothetical seam; two adapters make a real one. Add a seam only when something actually varies across it.

## Designing for testability

1. Accept dependencies, do not create them: `processOrder(order, paymentGateway)` against creating the gateway inside.
2. Return results, do not produce side effects: `calculateDiscount(cart): Discount` against mutating the cart.
3. Keep the surface small. Fewer methods need fewer tests, and fewer parameters make simpler test setup.

## Steps

1. Read the design doc's Problem and Decisions. Read the docs repo's ADRs on the area; where an ADR already settles a port or an adapter, the ADR wins over any recommendation below.
2. List the modules the story touches or adds in each repo, and name each by its framework part when it has one.
3. For each module, apply the deletion test and say whether it is deep or shallow. For a cluster of shallow modules, read [references/deepening.md](references/deepening.md) to classify its dependencies and place the seam.
4. Write each seam into the design doc's Shape section: where it sits, what interface it exposes, and how many adapters it has. A seam with one adapter is named as hypothetical and not built.
5. Check each interface against the rows the story adds: every row is reachable by a test through some interface.

Done when: every module of the design is marked deep or shallow, every seam is named with its adapter count, and every row is reachable through an interface.

## Alternatives

Design it twice when the developer asks for it, for a chosen candidate whose interface is still open: read [references/design-it-twice.md](references/design-it-twice.md). Without the request, design once.

Use the project's glossary vocabulary for domain words, from the glossary the profile's `glossary` key names (see `domain-docs`).
