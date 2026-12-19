---
id: pos-85
title: Restore the previous plan and repeat personal routines without duplicate carryover
type: feature
from: human
to: mobile
priority: high
status: done
assignee: codex
reviewer: human
parent: none
depends_on: []
branch: agent/mobile/daily-routines
worktree: none
scope: ["apps/mobile/src/modules/daily/**", ".agents/notes/module-progress.md"]
allowed_shared: ["apps/mobile/src/modules/daily/**", ".agents/notes/module-progress.md"]
created: 2026-12-19
updated: 2026-12-19
---

## Acceptance

Restore the previous plan and repeat personal routines without duplicate carryover. Owner review covers all listed paths. Verify with Bun tests and type checks.

## Resolution

Add a bounded previous version and recurring personal blocks. Verified workspace type checks, lint, architecture and 427 tests. Device checks remain in the tracker.

Validation with Bun on mobile and domain sources

```text
 427 pass
 0 fail
 1547 expect() calls
Ran 427 tests across 67 files. [547.00ms]
```
