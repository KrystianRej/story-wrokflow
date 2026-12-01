---
description: 'Work one tracker item through Understand, Requirements, Build, Prove and Ship. Usage: /story <work-item-id>, /story alone to continue work in progress, /story <work-item-id> hotfix.'
---

Load the `story` skill and follow it. Its arguments are what the developer typed after `/story`: `$ARGUMENTS`.

- A work item id: start that work item, or resume it if it was started before.
- Nothing: list the work in progress on this PC and continue the one the developer names.
- An id followed by `hotfix`: production is broken now; the skill's hotfix order applies (Understand, Build, Prove, Ship,
  then Requirements as the catch-up).
