---
id: pos-74
title: Show backup details and retry rejected records on demand
type: feature
from: human
to: mobile
priority: high
status: done
assignee: codex
reviewer: human
parent: none
depends_on: []
branch: agent/mobile/backup-progress
worktree: none
scope: ["apps/mobile/src/lib/db/**", "apps/mobile/src/lib/sync/**", "apps/mobile/src/modules/profile/components/backup-screen.tsx"]
allowed_shared: ["apps/mobile/src/lib/db/**", "apps/mobile/src/lib/sync/**", "apps/mobile/src/modules/profile/components/backup-screen.tsx"]
created: 2026-12-19
updated: 2026-12-19
---

## Acceptance

Show backup details and retry rejected records on demand. Owner review covers all listed paths. Verify with Bun tests and type checks.

## Resolution

Show account-scoped completion time and pending and failed counts alongside existing restore actions.

Validation with Bun on mobile and domain sources

```text
 402 pass
 0 fail
 1454 expect() calls
Ran 402 tests across 62 files. [479.00ms]
```
