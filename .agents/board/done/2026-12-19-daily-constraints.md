---
id: pos-86
title: Respect task order and reserve preparation and recovery time in daily previews
type: feature
from: human
to: mobile
priority: high
status: done
assignee: codex
reviewer: human
parent: none
depends_on: []
branch: agent/mobile/daily-constraints
worktree: none
scope: ["apps/mobile/src/modules/daily/**", ".agents/notes/module-progress.md"]
allowed_shared: ["apps/mobile/src/modules/daily/**", ".agents/notes/module-progress.md"]
created: 2026-12-19
updated: 2026-12-19
---

## Acceptance

Respect task order and reserve preparation and recovery time in daily previews. Owner review covers all listed paths. Verify with Bun tests and type checks.

## Resolution

Apply daily ordering, prevent cycles, account for buffers in scheduling and show conflicts. Local type checks, lint and architecture passed. Phone checks pending.

Validation with Bun on mobile and domain sources

```text
 431 pass
 0 fail
 1560 expect() calls
Ran 431 tests across 68 files. [602.00ms]
```
