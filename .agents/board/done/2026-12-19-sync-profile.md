---
id: pos-72
title: Derive profile backup labels from actual sync state and unsent records
type: bug
from: human
to: mobile
priority: high
status: done
assignee: codex
reviewer: human
parent: none
depends_on: []
branch: agent/mobile/sync-profile
worktree: none
scope: ["apps/mobile/src/lib/sync/sync-provider.tsx", "apps/mobile/src/modules/profile/**"]
allowed_shared: ["apps/mobile/src/lib/sync/sync-provider.tsx", "apps/mobile/src/modules/profile/**"]
created: 2026-12-19
updated: 2026-12-19
---

## Acceptance

Derive profile backup labels from actual sync state and unsent records. Owner review covers all listed paths. Verify with Bun tests and type checks.

## Resolution

Observe local queue changes and sync completions. Only report success after a completed sync with an empty queue.

Validation with Bun on mobile and domain sources

```text
 401 pass
 0 fail
 1451 expect() calls
Ran 401 tests across 62 files. [595.00ms]
```
