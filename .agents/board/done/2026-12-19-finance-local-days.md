---
id: pos-73
title: Project finance balances by local calendar day through clock changes
type: bug
from: human
to: mobile
priority: high
status: done
assignee: codex
reviewer: human
parent: none
depends_on: []
branch: agent/mobile/finance-local-days
worktree: none
scope: ["apps/mobile/src/modules/finance/lib/**"]
allowed_shared: ["apps/mobile/src/modules/finance/lib/**"]
created: 2026-12-19
updated: 2026-12-19
---

## Acceptance

Project finance balances by local calendar day through clock changes. Owner review covers all listed paths. Verify with Bun tests and type checks.

## Resolution

Use local dates for cost and depletion calculations. Tested spring and fall transitions in America/New_York.

Validation with Bun on mobile and domain sources

```text
 396 pass
 0 fail
 1405 expect() calls
Ran 396 tests across 62 files. [423.00ms]
```
