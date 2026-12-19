---
id: pos-67
title: Recover rejected Health and Faith backups and report skipped changes
type: bug
from: human
to: backend
priority: high
status: done
assignee: codex
reviewer: human
parent: none
depends_on: []
branch: agent/backend/sync-composite-ids
worktree: none
scope: ["apps/api/src/modules/sync/**", "apps/api/test/sync.test.ts", "apps/docs/content/docs/backend-api.mdx", "apps/mobile/src/lib/db/**", "apps/mobile/src/lib/sync/**"]
allowed_shared: ["apps/api/src/modules/sync/**", "apps/api/test/sync.test.ts", "apps/docs/content/docs/backend-api.mdx", "apps/mobile/src/lib/db/**", "apps/mobile/src/lib/sync/**"]
created: 2026-12-19
updated: 2026-12-19
---

## Acceptance

Recover rejected Health and Faith backups and report skipped changes. Owner review covers all listed paths. Verify with Bun tests and type checks.

## Resolution

Accept composite IDs, recover affected versions on upgrade and retain rejected versions for repair. Deploy the API first.

Validation with Bun on mobile and domain sources

```text
 397 pass
 0 fail
 1408 expect() calls
Ran 397 tests across 62 files. [486.00ms]
```
