---
id: pos-98
title: Respect travel and local time changes in individual practice
type: feature
from: human
to: mobile
priority: high
status: done
assignee: codex
reviewer: human
parent: none
depends_on: []
branch: agent/mobile/faith-travel
worktree: none
scope: ["apps/mobile/src/modules/faith/**", "packages/domain/src/faith/**", ".agents/notes/module-progress.md"]
allowed_shared: ["apps/mobile/src/modules/faith/**", "packages/domain/src/faith/**", ".agents/notes/module-progress.md"]
created: 2026-12-19
updated: 2026-12-19
---

## Acceptance

Respect travel and local time changes in individual practice. Owner review covers all listed paths. Verify with Bun tests and type checks.

## Resolution

Workspace types, lint and architecture checked. See module progress for device checks and limits.

Validation with Bun on mobile and domain sources

```text
 470 pass
 0 fail
 1682 expect() calls
Ran 470 tests across 79 files. [516.00ms]
```
