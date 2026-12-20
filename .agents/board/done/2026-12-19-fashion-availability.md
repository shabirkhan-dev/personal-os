---
id: pos-100
title: Recommend available pieces for the weather and occasion
type: feature
from: human
to: mobile
priority: high
status: done
assignee: codex
reviewer: human
parent: none
depends_on: []
branch: agent/mobile/fashion-availability
worktree: none
scope: ["apps/mobile/src/modules/fashion/**", "packages/domain/src/fashion/**", ".agents/notes/module-progress.md"]
allowed_shared: ["apps/mobile/src/modules/fashion/**", "packages/domain/src/fashion/**", ".agents/notes/module-progress.md"]
created: 2026-12-19
updated: 2026-12-19
---

## Acceptance

Recommend available pieces for the weather and occasion. Owner review covers all listed paths. Verify with Bun tests and type checks.

## Resolution

Workspace types, lint and architecture checked. See module progress for device checks and limits.

Validation with Bun on mobile and domain sources

```text
 473 pass
 0 fail
 1694 expect() calls
Ran 473 tests across 80 files. [584.00ms]
```
