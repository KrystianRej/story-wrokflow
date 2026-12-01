# Deepening

How to deepen a cluster of shallow modules safely, given its dependencies. It uses the words of `SKILL.md`: module, interface, seam, adapter.

## Dependency categories

Classify each dependency of the candidate. The category decides how the deepened module is tested across its seam.

1. In-process. Pure computation, in-memory state, no I/O. Always deepenable: merge the modules and test through the new interface directly. No adapter is needed.
2. Local-substitutable. A dependency with a local test stand-in (an in-memory database, an in-memory file system). Deepenable when the stand-in exists. The deepened module is tested with the stand-in in the suite. The seam is internal, with no port at the external interface.
3. Remote but owned. A service of ours across a network, such as the upstream service behind the BFF. Define a port at the seam. The deep module owns the logic and the transport is injected as an adapter. Tests use an in-memory adapter, production an HTTP adapter. The upstream stub is a ready second adapter for tests that need a running server.
4. True external. A third-party service we do not control. The deepened module takes it as an injected port, and tests provide a mock adapter.

Recommendation shape for category 3: "Define a port at the seam, with an HTTP adapter for production and an in-memory adapter for tests, so the logic sits in one deep module even though it is deployed across a network."

When an ADR in the docs repo already settles a port for this dependency, follow the ADR.

## Seam discipline

- One adapter makes a hypothetical seam; two make a real one. Introduce a port only when at least two adapters are justified, typically production and test. A single-adapter seam is indirection.
- A deep module can have internal seams, private to its implementation and used by its own tests, as well as the external seam at its interface. Keep internal seams out of the interface even when tests use them.

## Tests: replace, do not layer

- Old tests on the shallow modules become waste once tests at the deepened module's interface exist; delete them.
- Write new tests at the deepened module's interface, which is the test surface.
- Assert observable outcomes through the interface, not internal state.
- A test that must change when the implementation changes is testing past the interface.
