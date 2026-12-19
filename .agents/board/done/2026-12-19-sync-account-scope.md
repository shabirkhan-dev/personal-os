---
id: pos-68
title: Discard in-flight sync work when the account changes
type: bug
from: human
to: mobile
priority: high
status: done
assignee: codex
reviewer: human
parent: none
depends_on: []
branch: agent/mobile/sync-account-scope
worktree: none
scope: ["apps/mobile/src/lib/sync/**", "apps/mobile/src/lib/db/record-store.ts"]
allowed_shared: ["apps/mobile/src/lib/sync/**", "apps/mobile/src/lib/db/record-store.ts"]
created: 2026-12-19
updated: 2026-12-19
---

## Acceptance

Discard in-flight sync work when the account changes. Owner review covers all listed paths. Verify with Bun tests and type checks.

## Resolution

Invalidate old engines at account changes and guard queued writes in the SQLite transaction queue.

Validation with Bun on mobile and domain sources

```text
 398 pass
 0 fail
 1413 expect() calls
Ran 398 tests across 62 files. [506.00ms]
```
