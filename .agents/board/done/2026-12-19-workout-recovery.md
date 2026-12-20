---
id: pos-95
title: Restore interrupted workout timers and suggest equipment and recovery adjustments
type: feature
from: human
to: mobile
priority: high
status: done
assignee: codex
reviewer: human
parent: none
depends_on: []
branch: agent/mobile/workout-recovery
worktree: none
scope: ["apps/mobile/src/modules/workout/**", ".agents/notes/module-progress.md"]
allowed_shared: ["apps/mobile/src/modules/workout/**", ".agents/notes/module-progress.md"]
created: 2026-12-19
updated: 2026-12-19
---

## Acceptance

Restore interrupted workout timers and suggest equipment and recovery adjustments. Owner review covers all listed paths. Verify with Bun tests and type checks.

## Resolution

Persist timed sets and loaded reps, protect the active workout and offer session-only swaps. Local types, lint, architecture and tests passed. On-device verification pending.

Validation with Bun on mobile and domain sources

```text
 464 pass
 0 fail
 1666 expect() calls
Ran 464 tests across 76 files. [468.00ms]
```
