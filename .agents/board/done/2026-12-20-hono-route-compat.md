---
id: pos-108
title: Keep error reporting compatible with the Hono version on main
type: feature
from: human
to: backend
priority: high
status: done
assignee: codex
reviewer: human
parent: none
depends_on: []
branch: agent/backend/hono-route-compat
worktree: none
scope: ["apps/api/src/core/error-handler.ts", "apps/api/test/hardening.test.ts"]
allowed_shared: ["apps/api/src/core/error-handler.ts", "apps/api/test/hardening.test.ts"]
created: 2026-12-20
updated: 2026-12-20
---

## Acceptance

Keep error reporting compatible with the Hono version on main. Owner review covers all listed paths. Verify with Bun tests and type checks.

## Resolution

The Hono 5 dependency on main removed request.routePath. The error reporter now reads the matched route via hono/route. Verified the route template in the reporting test and ran 110 API tests, workspace lint and types, architecture and the Wrangler dry-run build.

Validation with Bun on mobile and domain sources

```text
 483 pass
 0 fail
 1718 expect() calls
Ran 483 tests across 81 files. [581.00ms]
```
